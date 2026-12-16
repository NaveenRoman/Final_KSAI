/**
 * Codexa AI — Screen Mentor Phase 2.4: JARVIS Multilingual Voice Integration Types
 * Defines data structures for the isolated JARVIS voice engine, conversation states,
 * speech recognition / synthesis models, and contextual application announcements.
 */

import { IDEName } from "../ide-recognition/types";

export type JarvisVoiceState =
  | "OFFLINE"
  | "REQUESTING_PERMISSIONS"
  | "CONNECTING"
  | "CONNECTED"
  | "LISTENING"
  | "THINKING"
  | "SPEAKING"
  | "INTERRUPTED"
  | "MUTED"
  | "PAUSED"
  | "ERROR"
  | "DISCONNECTED";

export type VoiceLanguage = "en" | "te" | "hi";

export interface VoiceLanguageMeta {
  code: VoiceLanguage;
  name: string;
  nativeName: string;
  bcp47: string;
  sttCode: string;
  defaultVoiceHint: string;
}

export interface VoiceTurn {
  id: string;
  role: "student" | "codexa" | "system";
  text: string;
  timestamp: number;
  language: VoiceLanguage;
}

export interface VoiceAnnouncementOptions {
  /** Minimum recognition confidence required before announcing (default: 0.70) */
  minConfidenceThreshold: number;
  /** Milliseconds to wait before repeating an announcement for an app (default: 25000ms) */
  cooldownMs: number;
  /** Whether proactive contextual announcements are enabled by the student */
  enabled: boolean;
}

export interface VoiceSessionState {
  voiceState: JarvisVoiceState;
  isMicMuted: boolean;
  isSpeakerMuted: boolean;
  selectedLanguage: VoiceLanguage;
  transcript: string;
  lastSpokenText: string | null;
  errorMessage: string | null;
  isPermissionGranted: boolean;
  hasGreeted: boolean;
  proactiveAnnouncementsEnabled: boolean;
  lastAnnouncedApp: IDEName | null;
  history: VoiceTurn[];
}

export interface SpeakOptions {
  language?: VoiceLanguage;
  interruptCurrent?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: Error) => void;
}

export interface UseJarvisVoiceReturn {
  voiceState: JarvisVoiceState;
  isMicMuted: boolean;
  isSpeakerMuted: boolean;
  isLiveGatewayConnected: boolean;
  isReconnecting: boolean;
  reconnectAttempts: number;
  selectedLanguage: VoiceLanguage;
  transcript: string;
  lastSpokenText: string | null;
  errorMessage: string | null;
  hasGreeted: boolean;
  proactiveAnnouncementsEnabled: boolean;
  lastAnnouncedApp: IDEName | null;
  history: VoiceTurn[];
  startVoiceSession: () => Promise<boolean>;
  stopVoiceSession: () => void;
  interrupt: () => void;
  toggleMute: () => void;
  toggleMicMute: () => void;
  toggleSpeakerMute: () => void;
  changeLanguage: (lang: VoiceLanguage) => void;
  toggleProactiveAnnouncements: () => void;
  speakText: (text: string, lang?: VoiceLanguage) => Promise<void>;
  triggerGreeting: (overrideName?: string | null) => Promise<void>;
  triggerVoiceTeach: (explicitQuestion?: string) => Promise<void>;
  triggerVoiceAutoCode: (explicitRequest?: string) => Promise<void>;
  speakGuidance: (headline: string, explanation?: string) => Promise<void>;
  speakAutoCodeExplanation: (targetFile: string, customExplanation?: string) => Promise<void>;
  sendContextUpdate: (
    ideName: string,
    confidence: number,
    details?: string,
    extra?: {
      language?: string;
      framework?: string;
      domain?: string;
      active_file?: string | null;
      errors?: string[];
    }
  ) => void;
  sendErrorAlert: (error: {
    fingerprint: string;
    summary: string;
    severity: string;
    announcement: string;
    application: string;
  }) => void;
  sendTextQuery: (content: string) => void;
}
