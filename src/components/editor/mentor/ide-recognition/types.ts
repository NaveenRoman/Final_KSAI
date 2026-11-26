/**
 * Codexa AI — Screen Mentor Phase 2.5 Stage C: Recognition Types
 * Data structures for universal development environment recognition,
 * decoupled programming language & framework detection, and epistemic tracking.
 */

import { EpistemicStatus } from "../context/types";

export type IDEName =
  | "Android Studio"
  | "Microsoft Visual Studio"
  | "Visual Studio Code"
  | "Antigravity"
  | "IntelliJ IDEA"
  | "PyCharm"
  | "Eclipse"
  | "Xcode"
  | "Cursor"
  | "NetBeans"
  | "Codexa Editor"
  | "Jupyter Notebook"
  | "JupyterLab"
  | "Google Colab"
  | "Kaggle Notebooks"
  | "Anaconda Navigator"
  | "Roblox Studio"
  | "Unity"
  | "Unreal Engine"
  | "Godot"
  | "GitHub Desktop"
  | "Postman"
  | "Docker Desktop"
  | "PowerShell"
  | "Command Prompt"
  | "Windows Terminal"
  | "Browser Developer Tools"
  | "Database Management Tool"
  | "Unknown IDE"
  | (string & {});

export type RecognitionStatus =
  | "idle"
  | "detecting"
  | "recognized"
  | "unknown"
  | "paused";

export type DevelopmentDomain =
  | "mobile_development"
  | "web_development"
  | "ai_data_science"
  | "game_development"
  | "desktop_systems"
  | "devops_cloud"
  | "database_development"
  | "general_programming";

export interface IDERecognitionScores {
  androidStudio: number;
  visualStudio: number;
  vsCode: number;
  antigravity?: number;
  [key: string]: number | undefined;
}

export interface UniversalRecognitionResult {
  applicationId: string;
  applicationName: IDEName;
  programmingLanguages: string[];
  frameworks: string[];
  developmentDomain: DevelopmentDomain;
  currentActivity: string | null;
  visibleProjectName: string | null;
  visibleActiveFile: string | null;
  confidence: number; // 0.00 to 1.00
  evidenceSources: string[];
  epistemicStatus: {
    application: EpistemicStatus;
    programmingLanguage: EpistemicStatus;
    framework: EpistemicStatus;
    activeFile: EpistemicStatus;
    activity: EpistemicStatus;
  };
  timestamp: number;
  generationId: string;
  scores: Record<string, number>;
}

export interface IDERecognitionResult {
  ideName: IDEName;
  confidence: number; // Normalized between 0.00 and 1.00
  status: RecognitionStatus;
  evidence: string[];
  dimensions?: { width: number; height: number };
  timestamp: number;
  scores?: IDERecognitionScores;
  /** Enriched Stage C universal metadata */
  universal?: UniversalRecognitionResult;
}

export interface RecognitionOptions {
  /** Sampling interval in milliseconds (default: 3500ms) */
  intervalMs?: number;
  /** Minimum confidence threshold to accept recognition; below this, defaults to Unknown IDE (default: 0.65) */
  minConfidenceThreshold?: number;
  /** Skip processing if the captured frame has not changed (default: true) */
  skipDuplicateFrames?: boolean;
}

export interface FrameAnalysisContext {
  width: number;
  height: number;
  trackLabel?: string;
  displaySurface?: string;
  /** Optional RGBA pixel data for direct canvas analysis */
  pixelData?: Uint8ClampedArray;
  /** Pre-extracted text hints or visual tokens (if available) */
  textClues?: string[];
  /** Functional region pixel contexts */
  regionalColors?: {
    hasVsCodeActivityBar?: boolean;
    hasVsPurpleAccent?: boolean;
    hasJetBrainsDarcula?: boolean;
    hasJetBrainsDualToolbars?: boolean;
    hasJetBrainsGreenRunCluster?: boolean;
    hasJetBrainsBottomStripe?: boolean;
  };
}
