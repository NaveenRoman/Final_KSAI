/**
 * Codexa AI — Screen Mentor Phase 2.4.2: Web Audio PCM Streamer
 * Handles browser microphone capture (resampled to 16 kHz signed 16-bit Int16 mono PCM)
 * and low-latency scheduled playback of 24 kHz Int16 PCM chunks with instant interruption.
 */

export interface PCMStreamerOptions {
  onAudioChunk?: (pcmData: ArrayBuffer) => void;
  onInterrupted?: () => void;
  onError?: (err: Error) => void;
}

export class PCMStreamer {
  private options: PCMStreamerOptions;
  private captureContext: AudioContext | null = null;
  private playbackContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private mediaSourceNode: MediaStreamAudioSourceNode | null = null;
  private scriptProcessorNode: ScriptProcessorNode | null = null;

  // Playback queue & scheduling
  private isCapturing = false;
  private isMicMuted = false;
  private isSpeakerMuted = false;
  private isPaused = false;
  private nextStartTime = 0;
  private activeSources: Set<AudioBufferSourceNode> = new Set();

  constructor(options: PCMStreamerOptions = {}) {
    this.options = options;
  }

  /**
   * Starts microphone capture at 16 kHz signed 16-bit mono PCM.
   */
  public async startCapture(): Promise<boolean> {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      this.options.onError?.(new Error("getUserMedia not supported in this browser"));
      return false;
    }

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.captureContext = new AudioCtx();
      this.playbackContext = new AudioCtx({ sampleRate: 24000 });

      // Ensure playback context is running
      if (this.playbackContext.state === "suspended") {
        await this.playbackContext.resume();
      }

      this.mediaSourceNode = this.captureContext.createMediaStreamSource(this.mediaStream);

      // Buffer size of 2048 gives low latency (~46ms @ 44.1kHz or ~42ms @ 48kHz)
      const bufferSize = 2048;
      this.scriptProcessorNode = this.captureContext.createScriptProcessor(bufferSize, 1, 1);

      const inputSampleRate = this.captureContext.sampleRate;
      const targetSampleRate = 16000;

      this.scriptProcessorNode.onaudioprocess = (e) => {
        if (!this.isCapturing || this.isMicMuted || this.isPaused) {
          return;
        }

        const inputChannelData = e.inputBuffer.getChannelData(0);

        // Downsample input float samples to 16 kHz
        const downsampled = this.downsampleTo16k(inputChannelData, inputSampleRate, targetSampleRate);

        // Convert Float32 [-1.0, 1.0] to signed 16-bit Int16 PCM little-endian
        const pcm16 = this.floatToInt16(downsampled);

        this.options.onAudioChunk?.(pcm16.buffer as ArrayBuffer);
      };

      this.mediaSourceNode.connect(this.scriptProcessorNode);
      this.scriptProcessorNode.connect(this.captureContext.destination);

      this.isCapturing = true;
      return true;
    } catch (err: any) {
      console.error("[PCMStreamer] Capture start error:", err);
      this.options.onError?.(err);
      return false;
    }
  }

  /**
   * Resamples Float32 audio to 16 kHz using linear interpolation.
   */
  private downsampleTo16k(
    inputData: Float32Array,
    inputRate: number,
    targetRate: number
  ): Float32Array {
    if (inputRate === targetRate) {
      return inputData;
    }

    const ratio = inputRate / targetRate;
    const outputLength = Math.round(inputData.length / ratio);
    const result = new Float32Array(outputLength);

    for (let i = 0; i < outputLength; i++) {
      const position = i * ratio;
      const index = Math.floor(position);
      const fraction = position - index;

      const sample1 = inputData[index] || 0;
      const sample2 = inputData[index + 1] !== undefined ? inputData[index + 1] : sample1;

      result[i] = sample1 + fraction * (sample2 - sample1);
    }

    return result;
  }

  /**
   * Converts Float32 audio samples [-1.0, 1.0] to Int16 [-32768, 32767].
   */
  private floatToInt16(floatData: Float32Array): Int16Array {
    const int16 = new Int16Array(floatData.length);
    for (let i = 0; i < floatData.length; i++) {
      const s = Math.max(-1, Math.min(1, floatData[i]));
      int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return int16;
  }

  /**
   * Plays a 24 kHz signed 16-bit Int16 PCM audio chunk received from JARVIS.
   */
  public playChunk(pcmBuffer: ArrayBuffer): void {
    if (this.isSpeakerMuted || this.isPaused || pcmBuffer.byteLength < 2) {
      return;
    }

    if (!this.playbackContext || this.playbackContext.state === "closed") {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.playbackContext = new AudioCtx({ sampleRate: 24000 });
    }

    if (this.playbackContext.state === "suspended") {
      this.playbackContext.resume().catch(() => {});
    }

    // Ensure byteLength is even for Int16Array alignment
    const alignedLen = pcmBuffer.byteLength - (pcmBuffer.byteLength % 2);
    if (alignedLen < 2) return;
    const int16View = new Int16Array(pcmBuffer, 0, alignedLen / 2);
    const floatSamples = new Float32Array(int16View.length);

    for (let i = 0; i < int16View.length; i++) {
      floatSamples[i] = int16View[i] / (int16View[i] < 0 ? 0x8000 : 0x7fff);
    }

    const audioBuffer = this.playbackContext.createBuffer(1, floatSamples.length, 24000);
    audioBuffer.getChannelData(0).set(floatSamples);

    const source = this.playbackContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.playbackContext.destination);

    // Schedule chunk smoothly and cap drift to prevent stale multi-second audio buildup
    const currentTime = this.playbackContext.currentTime;
    if (this.nextStartTime - currentTime > 2.5) {
      this.nextStartTime = currentTime + 0.05;
    }
    const startTime = Math.max(currentTime, this.nextStartTime);
    source.start(startTime);

    this.nextStartTime = startTime + audioBuffer.duration;
    this.activeSources.add(source);

    source.onended = () => {
      this.activeSources.delete(source);
    };
  }

  /**
   * Instantly halts active speech and purges all scheduled playback buffers.
   */
  public interrupt(): void {
    for (const source of this.activeSources) {
      try {
        source.stop();
        source.disconnect();
      } catch {}
    }
    this.activeSources.clear();

    if (this.playbackContext) {
      this.nextStartTime = this.playbackContext.currentTime;
    } else {
      this.nextStartTime = 0;
    }

    this.options.onInterrupted?.();
  }

  public setMicMuted(muted: boolean): void {
    this.isMicMuted = muted;
    if (this.mediaStream) {
      this.mediaStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }
  }

  public setSpeakerMuted(muted: boolean): void {
    this.isSpeakerMuted = muted;
    if (muted) {
      this.interrupt();
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      this.interrupt();
    }
  }

  public dispose(): void {
    this.isCapturing = false;
    this.interrupt();

    if (this.scriptProcessorNode) {
      try {
        this.scriptProcessorNode.disconnect();
      } catch {}
      this.scriptProcessorNode = null;
    }

    if (this.mediaSourceNode) {
      try {
        this.mediaSourceNode.disconnect();
      } catch {}
      this.mediaSourceNode = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.captureContext && this.captureContext.state !== "closed") {
      try {
        this.captureContext.close();
      } catch {}
      this.captureContext = null;
    }

    if (this.playbackContext && this.playbackContext.state !== "closed") {
      try {
        this.playbackContext.close();
      } catch {}
      this.playbackContext = null;
    }
  }
}
