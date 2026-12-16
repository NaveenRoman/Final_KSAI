/**
 * Codexa AI — Screen Mentor Phase 2.4.2: JARVIS Live WebSocket Client
 * Connects directly to the genuine JARVIS Python voice gateway (ws://localhost:8765/ws/mentor)
 * using short-lived single-use authentication tickets.
 */

import { PCMStreamer } from "./pcm-streamer";
import { JarvisVoiceState, VoiceLanguage } from "./types";

export interface JarvisLiveClientCallbacks {
  onStateChange: (state: JarvisVoiceState) => void;
  onTranscript: (text: string, isFinal: boolean, role: "user" | "assistant") => void;
  onInterrupted: () => void;
  onError: (error: string) => void;
  onDisconnect?: (unexpected: boolean, reason?: string) => void;
}

export interface ConnectOptions {
  studentName?: string | null;
  ideName?: string;
  language?: VoiceLanguage;
  wsUrl?: string;
}

export class JarvisLiveClient {
  private socket: WebSocket | null = null;
  private pcmStreamer: PCMStreamer | null = null;
  private callbacks: JarvisLiveClientCallbacks;
  private state: JarvisVoiceState = "OFFLINE";
  private isConnected = false;
  private isMicMuted = false;
  private isSpeakerMuted = false;
  private isPaused = false;
  private intentionalDisconnect = false;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private readyTimer: ReturnType<typeof setTimeout> | null = null;
  private interruptTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(callbacks: JarvisLiveClientCallbacks) {
    this.callbacks = callbacks;
  }

  public getState(): JarvisVoiceState {
    return this.state;
  }

  private setState(state: JarvisVoiceState): void {
    if (this.state === state) return;
    this.state = state;
    this.callbacks.onStateChange(state);
  }

  /**
   * Acquires a short-lived ticket from /api/mentor/screen-mentor/voice
   * and opens the bidirectional streaming WebSocket.
   */
  public async connect(options: ConnectOptions = {}): Promise<boolean> {
    if (this.isConnected || this.socket) {
      return true;
    }

    this.setState("REQUESTING_PERMISSIONS");

    try {
      // 1. Request single-use ticket from Next.js server
      const ticketRes = await fetch("/api/mentor/screen-mentor/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ticket",
          studentName: options.studentName || null,
          ideName: options.ideName || "Unknown IDE",
          language: options.language || "en",
        }),
      });

      if (!ticketRes.ok) {
        let errMsg = "Failed to obtain voice authorization ticket";
        try {
          const errorData = await ticketRes.json();
          errMsg = errorData.message || errorData.error || errMsg;
        } catch {}

        if (ticketRes.status === 401) {
          errMsg = "You must be signed in to access Codexa Screen Mentor. Please sign in to activate JARVIS voice mentoring.";
        } else if (ticketRes.status === 403) {
          errMsg = errMsg || "Screen Mentor access is restricted to authorized testers.";
        } else if (ticketRes.status === 429) {
          errMsg = "Voice ticket rate limit reached. Please wait a moment.";
        }
        throw new Error(errMsg);
      }

      const { ticket, wsUrl: serverWsUrl } = await ticketRes.json();
      const targetWsUrl = options.wsUrl || serverWsUrl || "ws://localhost:8765/ws/mentor";
      const fullUrl = `${targetWsUrl}?ticket=${encodeURIComponent(ticket)}`;

      // 2. Initialize Web Audio Streamer
      this.intentionalDisconnect = false;
      this.pcmStreamer = new PCMStreamer({
        onAudioChunk: (pcmBuffer) => {
          if (this.socket && this.socket.readyState === WebSocket.OPEN && !this.isMicMuted && !this.isPaused) {
            this.socket.send(pcmBuffer);
          }
        },
        onInterrupted: () => {
          this.callbacks.onInterrupted();
        },
        onError: (err) => {
          console.warn("[JarvisLiveClient] Audio streamer notice:", err);
        },
      });

      const captureStarted = await this.pcmStreamer.startCapture();
      if (!captureStarted) {
        throw new Error("Microphone permission was denied or microphone is unavailable. Voice mentoring requires microphone access.");
      }

      this.setState("CONNECTING");

      // 3. Connect WebSocket to Genuine JARVIS Voice Gateway
      const ws = new WebSocket(fullUrl);
      ws.binaryType = "arraybuffer";

      ws.onopen = () => {
        this.isConnected = true;
        this.setState("CONNECTING");

        // Keepalive heartbeat
        this.pingInterval = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping", timestamp: Date.now() }));
          }
        }, 15000);
      };

      ws.onmessage = (event) => {
        // Binary frame: 24 kHz Int16 PCM audio response
        if (event.data instanceof ArrayBuffer) {
          this.pcmStreamer?.playChunk(event.data);
          return;
        }

        // Text frame: JSON events
        if (typeof event.data === "string") {
          try {
            const data = JSON.parse(event.data);
            this.handleGatewayEvent(data);
          } catch (e) {
            console.warn("[JarvisLiveClient] JSON parse error:", e);
          }
        }
      };

      ws.onerror = (e) => {
        console.warn("[JarvisLiveClient] WebSocket notice:", e);
        this.setState("ERROR");
        this.callbacks.onError("Unable to connect to JARVIS Voice Gateway. Please ensure the local Python gateway is running on 127.0.0.1:8765.");
      };

      ws.onclose = (event: CloseEvent) => {
        const wasIntentional = this.intentionalDisconnect;
        this.teardownSocket();
        if (event.code === 1008) {
          this.setState("ERROR");
          const authReason = "Voice session authorization failed: " + (event.reason || "Invalid, expired, or rejected ticket.");
          this.callbacks.onError(authReason);
          this.callbacks.onDisconnect?.(false, authReason);
        } else {
          this.setState("OFFLINE");
          this.callbacks.onDisconnect?.(!wasIntentional, event.reason || undefined);
        }
      };

      this.socket = ws;
      return true;
    } catch (err: any) {
      this.teardownSocket();
      const message = err.message || "Failed to connect to JARVIS voice gateway";
      this.callbacks.onError(message);
      this.setState("ERROR");
      return false;
    }
  }

  private handleGatewayEvent(data: any): void {
    const type = data.type;

    if (type === "ready") {
      // Connected to original JARVIS Live runtime
      this.setState("CONNECTED");
      // Transition to LISTENING shortly after ready event unless speaking starts immediately
      if (this.readyTimer) clearTimeout(this.readyTimer);
      this.readyTimer = setTimeout(() => {
        this.readyTimer = null;
        if (this.state === "CONNECTED") {
          this.setState("LISTENING");
        }
      }, 800);
    } else if (type === "status") {
      const state = String(data.state || "").toUpperCase();
      if (state === "SPEAKING") {
        this.setState("SPEAKING");
      } else if (state === "THINKING") {
        this.setState("THINKING");
      } else if (state === "LISTENING") {
        if (!this.isMicMuted && !this.isPaused) {
          this.setState("LISTENING");
        }
      } else if (state === "MUTED") {
        this.setState("MUTED");
      }
    } else if (type === "transcript") {
      const text = String(data.content || "");
      const isFinal = Boolean(data.final);
      const role = data.role === "user" ? "user" : "assistant";
      if (text) {
        this.callbacks.onTranscript(text, isFinal, role);
      }
    } else if (type === "audio") {
      // Decode base64 audio frame
      const base64Data = data.data;
      if (base64Data) {
        const binaryStr = atob(base64Data);
        const len = binaryStr.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        this.pcmStreamer?.playChunk(bytes.buffer);
      }
    } else if (type === "interrupted") {
      this.pcmStreamer?.interrupt();
      this.callbacks.onInterrupted();
      this.setState("INTERRUPTED");
      if (this.interruptTimer) clearTimeout(this.interruptTimer);
      this.interruptTimer = setTimeout(() => {
        this.interruptTimer = null;
        if (this.state === "INTERRUPTED" && !this.isMicMuted && !this.isPaused) {
          this.setState("LISTENING");
        }
      }, 1000);
    } else if (type === "error") {
      this.setState("ERROR");
      this.callbacks.onError(data.message || data.code || "Voice engine notice");
    }
  }

  /**
   * Sends recognized IDE context update to JARVIS.
   */
  public sendContextUpdate(
    ideName: string,
    confidence: number,
    details: string = "",
    extraContext?: {
      language?: string;
      framework?: string;
      domain?: string;
      active_file?: string | null;
      errors?: string[];
    }
  ): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          type: "context_update",
          ide_name: ideName,
          confidence,
          details,
          language: extraContext?.language || "Unknown",
          framework: extraContext?.framework || "None",
          domain: extraContext?.domain || "general_programming",
          active_file: extraContext?.active_file || null,
          errors: extraContext?.errors || [],
        })
      );
    }
  }

  /**
   * Sends text question or TEACH query directly into the voice conversation.
   */
  public sendTextQuery(content: string): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          type: "text",
          content,
        })
      );
    }
  }

  /**
   * Sends proactive error alert to JARVIS Voice Gateway.
   */
  public sendErrorAlert(error: {
    fingerprint: string;
    summary: string;
    severity: string;
    announcement: string;
    application: string;
  }): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          type: "error_alert",
          error,
        })
      );
    }
  }

  /**
   * Signals immediate user interruption (barge-in) to stop playback under 100ms.
   */
  public sendUserInterruption(): void {
    if (this.pcmStreamer) {
      this.pcmStreamer.interrupt();
    }
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          type: "user_interruption",
          timestamp: Date.now(),
        })
      );
    }
  }

  /**
   * Instantly halts audio playback and sends genuine barge-in signal to JARVIS Live.
   */
  public interrupt(): void {
    this.sendUserInterruption();
    this.setState("INTERRUPTED");
    if (this.interruptTimer) clearTimeout(this.interruptTimer);
    this.interruptTimer = setTimeout(() => {
      this.interruptTimer = null;
      if (this.state === "INTERRUPTED" && !this.isMicMuted && !this.isPaused) {
        this.setState("LISTENING");
      }
    }, 300);
  }

  public setLanguage(language: VoiceLanguage): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: "set_language", language }));
    }
  }

  public setMicMuted(muted: boolean): void {
    this.isMicMuted = muted;
    this.pcmStreamer?.setMicMuted(muted);
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: "mute", muted }));
    }
    this.setState(this.isPaused ? "PAUSED" : muted ? "MUTED" : "LISTENING");
  }

  public setSpeakerMuted(muted: boolean): void {
    this.isSpeakerMuted = muted;
    this.pcmStreamer?.setSpeakerMuted(muted);
  }

  public setMuted(muted: boolean): void {
    this.setMicMuted(muted);
    this.setSpeakerMuted(muted);
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.pcmStreamer?.setPaused(paused);
    this.setState(paused ? "PAUSED" : this.isMicMuted ? "MUTED" : "LISTENING");
  }

  private teardownSocket(): void {
    this.isConnected = false;
    if (this.readyTimer) {
      clearTimeout(this.readyTimer);
      this.readyTimer = null;
    }
    if (this.interruptTimer) {
      clearTimeout(this.interruptTimer);
      this.interruptTimer = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.socket) {
      try {
        this.socket.close();
      } catch {}
      this.socket = null;
    }
    if (this.pcmStreamer) {
      this.pcmStreamer.dispose();
      this.pcmStreamer = null;
    }
  }

  public disconnect(): void {
    this.intentionalDisconnect = true;
    this.teardownSocket();
    this.setState("OFFLINE");
  }
}
