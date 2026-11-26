/**
 * Codexa AI — Screen Mentor Phase 2.5 Stage D: Proactive Developer Coaching Types
 * Structured data models for error detection, lifecycle tracking, anti-distraction
 * controls, and proactive multilingual voice interventions.
 */

export type ErrorSeverity = 'critical' | 'error' | 'warning' | 'info';

export type ErrorCategory =
  | 'build_failure'
  | 'compiler_error'
  | 'runtime_exception'
  | 'syntax_error'
  | 'type_error'
  | 'dependency_error'
  | 'api_http_error'
  | 'database_error'
  | 'container_error'
  | 'merge_conflict'
  | 'layout_overflow'
  | 'general_error';

export type ErrorResolutionStatus =
  | 'detected'
  | 'acknowledged'
  | 'investigating'
  | 'solution_proposed'
  | 'waiting_student_action'
  | 'no_longer_visible'
  | 'verified_resolved'
  | 'unresolved';

export interface DetectedError {
  fingerprint: string;
  application: string;
  language: string;
  framework: string;
  rawMessage: string;
  summary: string;
  file?: string | null;
  line?: number | null;
  column?: number | null;
  category: ErrorCategory;
  severity: ErrorSeverity;
  confidence: number;
  evidenceSource: 'terminal' | 'logcat' | 'problems_panel' | 'editor_gutter' | 'ocr' | 'build_output';
  firstObservedAt: number;
  lastObservedAt: number;
  observationCount: number;
  status: ErrorResolutionStatus;
  resolutionEvidence?: string | null;
  suggestedFix?: string | null;
  proactiveAnnounced: boolean;
}

export interface ProactiveCoachingConfig {
  minCooldownMs: number;
  minObservationConfirmation: number;
  quietMode: boolean;
  snoozeUntil: number;
}

export interface ProactiveIntervention {
  error: DetectedError;
  announcementText: {
    en: string;
    te: string;
    hi: string;
  };
  headline: string;
  pedagogicalAdvice: string;
  suggestedAction?: 'teach' | 'autocode' | 'explain';
}
