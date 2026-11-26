/**
 * Codexa AI — Screen Mentor Phase 2.3 Vision Types
 * Data structures for local frame processing, region segmentation,
 * sensitive data redaction, privacy consent, and cloud AI contracts.
 */

import { IDEName } from "../ide-recognition/types";

export type FunctionalRegionType =
  | "topTabBar"
  | "projectExplorer"
  | "codeEditor"
  | "terminalLogcat"
  | "statusBar"
  | "toolbar"
  | "unknown";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FunctionalRegion {
  type: FunctionalRegionType;
  bounds: BoundingBox;
  confidence: number;
  description: string;
}

export type SensitiveDataType =
  | "API_KEY"
  | "PASSWORD"
  | "BEARER_TOKEN"
  | "CONNECTION_STRING"
  | "PRIVATE_KEY"
  | "EMAIL_ADDRESS"
  | "AUTH_SECRET";

export interface RedactedSecret {
  type: SensitiveDataType;
  maskedPlaceholder: string;
  originalLength: number;
  bounds?: BoundingBox;
  lineSnippet?: string;
}

export interface ExtractedTextLine {
  text: string;
  bounds: BoundingBox;
  region: FunctionalRegionType;
  isErrorLine?: boolean;
  isWarningLine?: boolean;
  confidence: number;
}

export interface LocalVisionObservation {
  timestamp: number;
  ideName: IDEName;
  activeFile: string | null;
  openTabs: string[];
  detectedLanguage: string;
  regions: FunctionalRegion[];
  lines: ExtractedTextLine[];
  visibleCodeSnippet: string;
  detectedErrors: string[];
  detectedWarnings: string[];
  redactedSecrets: RedactedSecret[];
  confidence: number; // 0.0 to 1.0
  processingTimeMs: number;
  isDeduplicated?: boolean;
  recursionMaskApplied?: boolean;
}

export type CloudConsentStatus = "unprompted" | "granted" | "denied" | "revoked";

export interface CloudVisionRequestPayload {
  intent: "teach" | "autocode" | "explain-error" | "locate-action";
  studentPrompt?: string;
  ideName: string;
  activeFile: string | null;
  detectedLanguage: string;
  openTabs: string[];
  visibleCodeSnippet: string;
  detectedErrors: string[];
  detectedWarnings: string[];
  redactedSecretsCount: number;
  imagePayload?: {
    mimeType: "image/jpeg";
    base64Data: string;
    width: number;
    height: number;
  } | null;
}

export interface NormalizedCoordinates {
  xPercent: number; // 0 to 100
  yPercent: number; // 0 to 100
  widthPercent: number; // 0 to 100
  heightPercent: number; // 0 to 100
}

export interface VisualHighlight {
  id?: string;
  stepNumber?: number;
  targetElement: string;
  elementDescription?: string;
  approximateRegion?: FunctionalRegionType;
  normalizedCoords?: NormalizedCoordinates;
  instruction: string;
  confidence?: number;
}

export interface WaitingForAction {
  stepNumber: number;
  actionDescription: string;
  verificationClue?: string;
  requiresStudentConfirmation?: boolean;
}

export interface StepProgression {
  currentStep: number;
  totalSteps: number;
  completed: boolean;
  activeStepTitle?: string;
  whyRequired?: string;
}

export interface CloudVisionResponseData {
  success: boolean;
  intent: "teach" | "autocode" | "explain-error" | "locate-action";
  detectedIde: string;
  visibleContext: {
    file: string | null;
    language: string;
    activeTab: string | null;
    detectedErrors: string[];
    isWrongFile?: boolean;
    suggestedCorrectFile?: string;
  };
  pedagogicalGuidance: {
    headline: string;
    explanation: string;
    stepByStepInstructions: string[];
    suggestedNextAction: string;
    targetLocationHint?: string;
    whyRequired?: string;
  };
  visualHighlights?: VisualHighlight[];
  waitingForAction?: WaitingForAction;
  stepProgression?: StepProgression;
  isWrongFile?: boolean;
  suggestedCorrectFile?: string;
  codeSuggestion?: {
    targetFile: string;
    codeSnippet: string;
    explanation: string;
    reviewRequired: boolean;
    existingCodeContext?: string;
    changesSummary?: string;
  };
  confidence: number;
  evidence: string[];
  modelUsed?: string;
  latencyMs?: number;
}
