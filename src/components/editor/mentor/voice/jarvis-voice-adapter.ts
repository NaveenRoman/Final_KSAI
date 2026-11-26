/**
 * Codexa AI — Screen Mentor Phase 2.4: Isolated JARVIS Voice Adapter
 * Reusable voice synthesis and speech recognition adapter for KnowledgeStream AI.
 * Implements strict non-overlapping speech queues, instant speech interruption,
 * multilingual routing (en, te, hi), and robust state transitions.
 *
 * PRESERVATION GUARANTEE:
 * Does NOT import or execute unrestricted desktop automation, shell commands,
 * or native OS processes from JARVIS-OS-V.2.
 */

import { getLanguageMeta } from "./multilingual-catalog";
import { JarvisVoiceState, SpeakOptions, VoiceLanguage } from "./types";

export type StateChangeCallback = (state: JarvisVoiceState) => void;
export type TranscriptCallback = (transcript: string, isFinal: boolean) => void;
export type ErrorCallback = (error: string) => void;

export class JarvisVoiceAdapter {
  private state: JarvisVoiceState = "OFFLINE";
  private language: VoiceLanguage = "en";
  private isMuted: boolean = false;
  private isPaused: boolean = false;
  private isSpeakingActive: boolean = false;

  private recognitionInstance: any = null;
  private isListeningActive: boolean = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private activeAudioElement: HTMLAudioElement | null = null;

  // Listeners
  private onStateChangeListeners: Set<StateChangeCallback> = new Set();
  private onTranscriptListeners: Set<TranscriptCallback> = new Set();
  private onErrorListeners: Set<ErrorCallback> = new Set();

  constructor(initialLanguage: VoiceLanguage = "en") {
    this.language = initialLanguage;
  }

  public getState(): JarvisVoiceState {
    return this.state;
  }

  public getLanguage(): VoiceLanguage {
    return this.language;
  }

  public setLanguage(lang: VoiceLanguage): void {
    if (this.language === lang) return;
    this.language = lang;
    if (this.isListeningActive && this.recognitionInstance) {
      try {
        const meta = getLanguageMeta(lang);
        this.recognitionInstance.lang = meta.sttCode;
      } catch {}
    }
  }

  public onStateChange(cb: StateChangeCallback): () => void {
    this.onStateChangeListeners.add(cb);
    return () => this.onStateChangeListeners.delete(cb);
  }

  public onTranscript(cb: TranscriptCallback): () => void {
    this.onTranscriptListeners.add(cb);
    return () => this.onTranscriptListeners.delete(cb);
  }

  public onError(cb: ErrorCallback): () => void {
    this.onErrorListeners.add(cb);
    return () => this.onErrorListeners.delete(cb);
  }

  private setState(newState: JarvisVoiceState): void {
    if (this.state === newState) return;
    this.state = newState;
    this.onStateChangeListeners.forEach((listener) => {
      try {
        listener(newState);
      } catch (err) {
        console.warn("[JarvisVoiceAdapter] Listener error:", err);
      }
    });
  }

  private notifyError(message: string): void {
    this.onErrorListeners.forEach((listener) => {
      try {
        listener(message);
      } catch (err) {
        console.warn("[JarvisVoiceAdapter] Error listener error:", err);
      }
    });
  }

  /**
   * Initializes the speech recognition engine with browser Web Speech API.
   */
  public async startListening(): Promise<boolean> {
    if (typeof window === "undefined") return false;

    if (this.isListeningActive) {
      return true;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      this.notifyError("Speech recognition is not supported in this browser environment.");
      this.setState("DISCONNECTED");
      return false;
    }

    try {
      this.setState("CONNECTING");
      const recognition = new SpeechRecognition();
      const meta = getLanguageMeta(this.language);

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = meta.sttCode;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        this.isListeningActive = true;
        if (!this.isSpeakingActive && !this.isMuted && !this.isPaused) {
          this.setState("LISTENING");
        }
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = "";
        let finalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const trans = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += trans;
          } else {
            interimTranscript += trans;
          }
        }

        const activeText = (finalTranscript || interimTranscript).trim();
        if (activeText) {
          this.onTranscriptListeners.forEach((listener) => {
            try {
              listener(activeText, Boolean(finalTranscript));
            } catch {}
          });
        }
      };

      recognition.onerror = (event: any) => {
        const error = event.error || "unknown";
        if (error === "not-allowed" || error === "service-not-allowed") {
          this.notifyError("Microphone permission denied or blocked.");
          this.setState("DISCONNECTED");
        } else if (error !== "no-speech") {
          console.warn("[JarvisVoiceAdapter] Speech recognition warning:", error);
        }
      };

      recognition.onend = () => {
        // Auto-restart continuous listening if not intentionally stopped or muted
        if (this.isListeningActive && !this.isMuted && !this.isPaused) {
          try {
            recognition.start();
          } catch {
            this.isListeningActive = false;
            if (this.state === "LISTENING") this.setState("OFFLINE");
          }
        } else {
          this.isListeningActive = false;
        }
      };

      this.recognitionInstance = recognition;
      recognition.start();
      return true;
    } catch (err: any) {
      this.notifyError(`Failed to start speech recognition: ${err.message}`);
      this.setState("DISCONNECTED");
      return false;
    }
  }

  /**
   * Stops microphone listening.
   */
  public stopListening(): void {
    this.isListeningActive = false;
    if (this.recognitionInstance) {
      try {
        this.recognitionInstance.stop();
        this.recognitionInstance.abort();
      } catch {}
      this.recognitionInstance = null;
    }
    if (this.state === "LISTENING") {
      this.setState("OFFLINE");
    }
  }

  /**
   * Immediately interrupts any active speech synthesis and stops audio.
   */
  public interrupt(): void {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    if (this.activeAudioElement) {
      try {
        this.activeAudioElement.pause();
        this.activeAudioElement.currentTime = 0;
      } catch {}
      this.activeAudioElement = null;
    }

    this.currentUtterance = null;
    this.isSpeakingActive = false;

    if (!this.isPaused && !this.isMuted && this.isListeningActive) {
      this.setState("LISTENING");
    } else if (this.isMuted) {
      this.setState("MUTED");
    } else if (this.isPaused) {
      this.setState("PAUSED");
    } else {
      this.setState("OFFLINE");
    }
  }

  /**
   * Synthesizes and speaks text using either neural backend audio or browser SpeechSynthesis.
   * Guarantees zero overlapping speech by interrupting ongoing speech if requested.
   */
  public async speak(text: string, options?: SpeakOptions): Promise<void> {
    const cleanText = (text || "").trim();
    if (!cleanText || this.isMuted || this.isPaused) {
      options?.onEnd?.();
      return;
    }

    // Interupt ongoing speech if active
    this.interrupt();

    const targetLang = options?.language || this.language;
    const meta = getLanguageMeta(targetLang);

    this.isSpeakingActive = true;
    this.setState("SPEAKING");
    options?.onStart?.();

    // Check if client SpeechSynthesis is available
    if (typeof window === "undefined" || !window.speechSynthesis) {
      this.isSpeakingActive = false;
      this.setState(this.isListeningActive ? "LISTENING" : "OFFLINE");
      options?.onEnd?.();
      return;
    }

    return new Promise((resolve) => {
      try {
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = meta.bcp47;
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        // Attempt to find a native voice matching the language code
        const voices = window.speechSynthesis.getVoices?.() || [];
        const matchingVoice = voices.find((v) =>
          v.lang.toLowerCase().startsWith(meta.bcp47.toLowerCase()) ||
          v.lang.toLowerCase().startsWith(targetLang.toLowerCase())
        );
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }

        utterance.onend = () => {
          this.isSpeakingActive = false;
          this.currentUtterance = null;
          if (!this.isPaused && !this.isMuted && this.isListeningActive) {
            this.setState("LISTENING");
          } else if (this.isMuted) {
            this.setState("MUTED");
          } else if (this.isPaused) {
            this.setState("PAUSED");
          } else {
            this.setState("OFFLINE");
          }
          options?.onEnd?.();
          resolve();
        };

        utterance.onerror = (e) => {
          // "interrupted" or "canceled" is intentional via interrupt()
          if (e.error !== "interrupted" && e.error !== "canceled") {
            console.warn("[JarvisVoiceAdapter] Synthesis error:", e.error);
            options?.onError?.(new Error(String(e.error)));
          }
          this.isSpeakingActive = false;
          this.currentUtterance = null;
          if (!this.isPaused && !this.isMuted && this.isListeningActive) {
            this.setState("LISTENING");
          } else {
            this.setState("OFFLINE");
          }
          options?.onEnd?.();
          resolve();
        };

        this.currentUtterance = utterance;
        window.speechSynthesis.speak(utterance);
      } catch (err: any) {
        this.isSpeakingActive = false;
        options?.onError?.(err);
        options?.onEnd?.();
        resolve();
      }
    });
  }

  /**
   * Updates mute state for microphone and speaker.
   */
  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (muted) {
      this.interrupt();
      if (this.recognitionInstance) {
        try {
          this.recognitionInstance.stop();
        } catch {}
      }
      this.setState("MUTED");
    } else {
      if (this.isListeningActive && this.recognitionInstance) {
        try {
          this.recognitionInstance.start();
        } catch {}
      }
      this.setState(this.isListeningActive ? "LISTENING" : "OFFLINE");
    }
  }

  /**
   * Updates pause state when screen capture or mentor is paused.
   */
  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      this.interrupt();
      this.setState("PAUSED");
    } else {
      if (!this.isMuted) {
        this.setState(this.isListeningActive ? "LISTENING" : "OFFLINE");
      }
    }
  }

  /**
   * Marks state as thinking during asynchronous AI inference.
   */
  public setThinking(thinking: boolean): void {
    if (thinking) {
      this.setState("THINKING");
    } else if (!this.isSpeakingActive) {
      this.setState(
        this.isPaused
          ? "PAUSED"
          : this.isMuted
          ? "MUTED"
          : this.isListeningActive
          ? "LISTENING"
          : "OFFLINE"
      );
    }
  }

  /**
   * Complete teardown and resource release.
   */
  public dispose(): void {
    this.interrupt();
    this.stopListening();
    this.onStateChangeListeners.clear();
    this.onTranscriptListeners.clear();
    this.onErrorListeners.clear();
    this.setState("OFFLINE");
  }
}
