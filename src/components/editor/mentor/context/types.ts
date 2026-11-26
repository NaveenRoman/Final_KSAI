/**
 * Codexa AI — Screen Mentor Phase 2.5: Context & Observation Types
 * Data structures for continuous screen observation, adaptive sampling,
 * and structured temporary session context.
 */

export type EpistemicStatus = "directly_observed" | "inferred" | "unknown";

export interface SessionObservationEntry {
  id: string;
  timestamp: number;
  application: string;
  summary: string;
  category: "app_switch" | "code_change" | "terminal_output" | "error_detected" | "step_action" | "general";
  metadata?: Record<string, any>;
}

export interface SessionContextData {
  // Student & Language profile
  studentId: string | null;
  studentName: string | null;
  spokenLanguage: string; // "en" | "te" | "hi"

  // Observed Development Environment
  currentApplication: string;
  applicationConfidence: number;
  detectedProgrammingLanguage: string;
  detectedFramework: string;
  developmentDomain: string;
  generationId?: string;

  // Visible workspace state
  visibleProjectName: string | null;
  visibleActiveFile: string | null;
  visibleCodeSnippet: string;
  visibleTerminalOutput: string;
  detectedErrors: string[];
  structuredErrors?: import("../coaching/types").DetectedError[];

  // Task & Learning Progression
  currentLearningObjective: string | null;
  currentDevelopmentTask: string | null;
  completedSteps: string[];
  pendingSteps: string[];
  activeStepIndex: number;

  // Interaction history & recent evidence
  lastStudentQuestion: string | null;
  recentObservations: SessionObservationEntry[];

  // Epistemic distinction: clearly categorizes certainty
  epistemicConfidence: {
    application: EpistemicStatus;
    programmingLanguage: EpistemicStatus;
    framework: EpistemicStatus;
    activeFile: EpistemicStatus;
    codeContext: EpistemicStatus;
    terminalContext: EpistemicStatus;
    errors: EpistemicStatus;
    currentTask: EpistemicStatus;
  };

  lastUpdated: number;
}

export interface AdaptiveObservationConfig {
  /** Base observation interval when normal changes are occurring (ms) */
  baseIntervalMs: number;
  /** Accelerated observation interval when active rapid changes or steps are observed (ms) */
  activeIntervalMs: number;
  /** Extended interval when screen is completely static/idle (ms) */
  idleIntervalMs: number;
  /** Perceptual hash difference threshold to detect meaningful frame change (0.0 to 1.0) */
  changeThreshold: number;
  /** Maximum number of recent observations retained in session context */
  maxRecentObservations: number;
  /** Maximum queue length for frame analysis to ensure backpressure */
  maxQueueSize: number;
}

export interface ScreenObservationState {
  isObserving: boolean;
  isPaused: boolean;
  currentIntervalMs: number;
  lastChangeDetectedAt: number;
  frameCount: number;
  deduplicatedCount: number;
  analyzedCount: number;
  lastPerceptualHash: string | null;
  currentDifferenceRatio: number;
  isProcessingFrame: boolean;
  recentChangeDetected: boolean;
}

export interface ObservationEventDetail {
  type: "frame_changed" | "app_switched" | "error_detected" | "step_completed";
  summary: string;
  context: Partial<SessionContextData>;
  timestamp: number;
}
