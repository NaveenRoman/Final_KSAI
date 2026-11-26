/**
 * Codexa AI — Screen Mentor Phase 2.4: Contextual Speech Announcer Guard
 * Evaluates foreground IDE recognition events against confidence thresholds,
 * announcement cooldown intervals, active mute/pause states, and student settings.
 */

import { IDEName, IDERecognitionResult } from "../ide-recognition/types";
import { formatAppAnnouncement } from "./multilingual-catalog";
import { VoiceAnnouncementOptions, VoiceLanguage } from "./types";

export const DEFAULT_ANNOUNCEMENT_OPTIONS: VoiceAnnouncementOptions = {
  minConfidenceThreshold: 0.70,
  cooldownMs: 25000,
  enabled: true,
};

export interface AnnouncementEvaluation {
  shouldAnnounce: boolean;
  message: string | null;
  targetApp: IDEName | null;
  reason?: string;
}

export class SpeechAnnouncerGuard {
  private lastAnnouncedApp: IDEName | null = null;
  private lastAnnouncedTimestamp: number = 0;
  private options: VoiceAnnouncementOptions;

  constructor(options?: Partial<VoiceAnnouncementOptions>) {
    this.options = { ...DEFAULT_ANNOUNCEMENT_OPTIONS, ...options };
  }

  public updateOptions(newOptions: Partial<VoiceAnnouncementOptions>): void {
    this.options = { ...this.options, ...newOptions };
  }

  public getOptions(): VoiceAnnouncementOptions {
    return { ...this.options };
  }

  public getLastAnnouncedApp(): IDEName | null {
    return this.lastAnnouncedApp;
  }

  public getLastAnnouncedTimestamp(): number {
    return this.lastAnnouncedTimestamp;
  }

  /**
   * Evaluates whether an announcement should be spoken for an IDE recognition event.
   */
  public evaluate(params: {
    ideResult: IDERecognitionResult;
    language: VoiceLanguage;
    isPaused: boolean;
    isMuted: boolean;
    isSharing: boolean;
    now?: number;
  }): AnnouncementEvaluation {
    const { ideResult, language, isPaused, isMuted, isSharing } = params;
    const now = params.now ?? Date.now();

    // 1. Check student preference toggle
    if (!this.options.enabled) {
      return {
        shouldAnnounce: false,
        message: null,
        targetApp: null,
        reason: "PROACTIVE_ANNOUNCEMENTS_DISABLED",
      };
    }

    // 2. Check mute, pause, and screen sharing status
    if (!isSharing) {
      return {
        shouldAnnounce: false,
        message: null,
        targetApp: null,
        reason: "SCREEN_NOT_SHARING",
      };
    }

    if (isPaused) {
      return {
        shouldAnnounce: false,
        message: null,
        targetApp: null,
        reason: "CAPTURE_PAUSED",
      };
    }

    if (isMuted) {
      return {
        shouldAnnounce: false,
        message: null,
        targetApp: null,
        reason: "SPEAKER_MUTED",
      };
    }

    // 3. Reject Unknown or unrecognized applications
    if (ideResult.ideName === "Unknown IDE") {
      return {
        shouldAnnounce: false,
        message: null,
        targetApp: null,
        reason: "UNKNOWN_IDE",
      };
    }

    // 4. Enforce strict confidence threshold (minimum 0.70)
    if (ideResult.confidence < this.options.minConfidenceThreshold) {
      return {
        shouldAnnounce: false,
        message: null,
        targetApp: null,
        reason: `CONFIDENCE_TOO_LOW_${Math.round(ideResult.confidence * 100)}%`,
      };
    }

    // 5. Avoid repeated announcements for the exact same application within cooldown
    const isSameApp = this.lastAnnouncedApp === ideResult.ideName;
    const elapsed = now - this.lastAnnouncedTimestamp;

    if (isSameApp && elapsed < this.options.cooldownMs) {
      return {
        shouldAnnounce: false,
        message: null,
        targetApp: ideResult.ideName,
        reason: `COOLDOWN_ACTIVE_${Math.round((this.options.cooldownMs - elapsed) / 1000)}s_REMAINING`,
      };
    }

    // 6. Generate multilingual announcement text
    const message = formatAppAnnouncement(language, ideResult.ideName);
    if (!message) {
      return {
        shouldAnnounce: false,
        message: null,
        targetApp: ideResult.ideName,
        reason: "NO_MESSAGE_AVAILABLE",
      };
    }

    return {
      shouldAnnounce: true,
      message,
      targetApp: ideResult.ideName,
    };
  }

  /**
   * Commits an announcement to update the cooldown and history state.
   */
  public recordAnnouncement(ideName: IDEName, timestamp?: number): void {
    this.lastAnnouncedApp = ideName;
    this.lastAnnouncedTimestamp = timestamp ?? Date.now();
  }

  /**
   * Resets the announcer history (e.g. when session restarts).
   */
  public reset(): void {
    this.lastAnnouncedApp = null;
    this.lastAnnouncedTimestamp = 0;
  }
}
