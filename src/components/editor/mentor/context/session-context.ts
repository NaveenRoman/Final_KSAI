/**
 * Codexa AI — Screen Mentor Phase 2.5: Temporary Session Context Manager
 * Maintains structured in-memory state of the student's development session.
 * Tracks application, language, framework, visible code, terminal, errors, and task progress.
 * Adheres strictly to ephemeral session boundaries: zero persistent tracking or data leakage.
 */

import {
  EpistemicStatus,
  SessionContextData,
  SessionObservationEntry,
} from "./types";

export function createInitialSessionContext(
  studentId: string | null = null,
  studentName: string | null = null,
  spokenLanguage: string = "en"
): SessionContextData {
  return {
    studentId,
    studentName,
    spokenLanguage,

    currentApplication: "Unknown IDE",
    applicationConfidence: 0.0,
    detectedProgrammingLanguage: "Unknown",
    detectedFramework: "None",
    developmentDomain: "general_programming",
    generationId: `gen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,

    visibleProjectName: null,
    visibleActiveFile: null,
    visibleCodeSnippet: "",
    visibleTerminalOutput: "",
    detectedErrors: [],
    structuredErrors: [],

    currentLearningObjective: null,
    currentDevelopmentTask: null,
    completedSteps: [],
    pendingSteps: [],
    activeStepIndex: 0,

    lastStudentQuestion: null,
    recentObservations: [],

    epistemicConfidence: {
      application: "unknown",
      programmingLanguage: "unknown",
      framework: "unknown",
      activeFile: "unknown",
      codeContext: "unknown",
      terminalContext: "unknown",
      errors: "unknown",
      currentTask: "unknown",
    },

    lastUpdated: Date.now(),
  };
}

export type ContextChangeListener = (context: SessionContextData) => void;

export class SessionContextManager {
  private context: SessionContextData;
  private listeners: Set<ContextChangeListener> = new Set();
  private maxObservations: number = 20;

  constructor(
    studentId: string | null = null,
    studentName: string | null = null,
    spokenLanguage: string = "en"
  ) {
    this.context = createInitialSessionContext(studentId, studentName, spokenLanguage);
  }

  public getContext(): Readonly<SessionContextData> {
    return this.context;
  }

  public subscribe(listener: ContextChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setStudentProfile(studentId: string | null, studentName: string | null): void {
    if (this.context.studentId !== studentId || this.context.studentName !== studentName) {
      this.context.studentId = studentId;
      this.context.studentName = studentName;
      this.notify();
    }
  }

  private notify(): void {
    this.context.lastUpdated = Date.now();
    for (const listener of this.listeners) {
      try {
        listener(this.context);
      } catch (err) {
        console.warn("[SessionContextManager] Listener notification error:", err);
      }
    }
  }

  /**
   * Records a discrete observation event into the temporal trace.
   */
  public recordObservation(
    summary: string,
    category: SessionObservationEntry["category"] = "general",
    metadata?: Record<string, any>
  ): void {
    const entry: SessionObservationEntry = {
      id: crypto.randomUUID ? crypto.randomUUID() : `obs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      application: this.context.currentApplication,
      summary,
      category,
      metadata,
    };

    const updated = [entry, ...this.context.recentObservations].slice(0, this.maxObservations);
    this.context.recentObservations = updated;
    this.notify();
  }

  /**
   * Handles application switching cleanly: updates app, clears stale window context.
   */
  public onApplicationSwitch(newApp: string, confidence: number): boolean {
    if (!newApp || newApp === this.context.currentApplication) {
      return false;
    }

    const previousApp = this.context.currentApplication;
    this.context.currentApplication = newApp;
    this.context.applicationConfidence = confidence;
    this.context.generationId = `gen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.context.epistemicConfidence.application = confidence >= 0.7 ? "directly_observed" : "inferred";

    // Clear stale window-specific context on application switch
    this.context.visibleActiveFile = null;
    this.context.visibleCodeSnippet = "";
    this.context.visibleTerminalOutput = "";
    this.context.detectedErrors = [];
    this.context.epistemicConfidence.activeFile = "unknown";
    this.context.epistemicConfidence.codeContext = "unknown";
    this.context.epistemicConfidence.terminalContext = "unknown";
    this.context.epistemicConfidence.errors = "unknown";

    this.recordObservation(
      `Switched application from ${previousApp} to ${newApp} (confidence: ${Math.round(confidence * 100)}%)`,
      "app_switch",
      { previousApp, newApp, confidence }
    );

    return true;
  }

  /**
   * Updates detected programming language and framework.
   */
  public updateLanguageAndFramework(
    language: string,
    framework: string = "None",
    langConfidence: EpistemicStatus = "directly_observed",
    frameworkConfidence: EpistemicStatus = "inferred",
    domain?: string
  ): void {
    let changed = false;

    if (language && language !== this.context.detectedProgrammingLanguage) {
      this.context.detectedProgrammingLanguage = language;
      this.context.epistemicConfidence.programmingLanguage = langConfidence;
      changed = true;
    }

    if (framework && framework !== this.context.detectedFramework) {
      this.context.detectedFramework = framework;
      this.context.epistemicConfidence.framework = frameworkConfidence;
      changed = true;
    }

    if (domain && domain !== this.context.developmentDomain) {
      this.context.developmentDomain = domain;
      changed = true;
    }

    if (changed) {
      this.recordObservation(
        `Development stack detected: ${language} / ${framework}${domain ? ` (${domain})` : ""}`,
        "code_change",
        { language, framework, domain }
      );
    }
  }

  /**
   * Updates visible workspace content (active file, visible code, terminal).
   */
  public updateVisibleContent(params: {
    activeFile?: string | null;
    projectName?: string | null;
    codeSnippet?: string;
    terminalOutput?: string;
  }): void {
    let changed = false;

    if (params.activeFile !== undefined && params.activeFile !== this.context.visibleActiveFile) {
      this.context.visibleActiveFile = params.activeFile;
      this.context.epistemicConfidence.activeFile = params.activeFile ? "directly_observed" : "unknown";
      changed = true;
    }

    if (params.projectName !== undefined && params.projectName !== this.context.visibleProjectName) {
      this.context.visibleProjectName = params.projectName;
      changed = true;
    }

    if (params.codeSnippet !== undefined && params.codeSnippet !== this.context.visibleCodeSnippet) {
      this.context.visibleCodeSnippet = params.codeSnippet;
      this.context.epistemicConfidence.codeContext = params.codeSnippet ? "directly_observed" : "unknown";
      changed = true;
    }

    if (params.terminalOutput !== undefined && params.terminalOutput !== this.context.visibleTerminalOutput) {
      this.context.visibleTerminalOutput = params.terminalOutput;
      this.context.epistemicConfidence.terminalContext = params.terminalOutput ? "directly_observed" : "unknown";
      changed = true;
    }

    if (changed) {
      this.notify();
    }
  }

  /**
   * Updates detected visible development errors.
   */
  public setDetectedErrors(errors: string[]): boolean {
    const isDifferent =
      errors.length !== this.context.detectedErrors.length ||
      errors.some((err, i) => err !== this.context.detectedErrors[i]);

    if (!isDifferent) return false;

    this.context.detectedErrors = errors;
    this.context.epistemicConfidence.errors = errors.length > 0 ? "directly_observed" : "unknown";

    if (errors.length > 0) {
      this.recordObservation(
        `Detected ${errors.length} visible error(s): ${errors[0].slice(0, 80)}`,
        "error_detected",
        { errors }
      );
    } else {
      this.notify();
    }

    return true;
  }

  /**
   * Updates structured error models with lifecycle tracking.
   */
  public updateStructuredErrors(errors: import("../coaching/types").DetectedError[]): void {
    this.context.structuredErrors = errors;
    this.setDetectedErrors(errors.map((e) => e.summary));
  }

  /**
   * Records student query for immediate context binding.
   */
  public recordStudentQuestion(question: string): void {
    if (!question || !question.trim()) return;
    this.context.lastStudentQuestion = question.trim();
    this.recordObservation(`Student asked: "${question.trim()}"`, "step_action");
  }

  /**
   * Updates development task and step progression.
   */
  public updateTaskPlan(
    objective: string,
    task: string,
    steps: string[],
    activeStepIndex: number = 0
  ): void {
    this.context.currentLearningObjective = objective;
    this.context.currentDevelopmentTask = task;
    this.context.pendingSteps = steps.slice(activeStepIndex);
    this.context.completedSteps = steps.slice(0, activeStepIndex);
    this.context.activeStepIndex = activeStepIndex;
    this.context.epistemicConfidence.currentTask = "directly_observed";

    this.recordObservation(
      `Development task updated: "${task}" (Step ${activeStepIndex + 1} of ${steps.length})`,
      "step_action",
      { objective, task, activeStepIndex }
    );
  }

  /**
   * Advances the current teaching step after visual verification or confirmation.
   */
  public advanceStep(stepDescription?: string): void {
    const nextIndex = this.context.activeStepIndex + 1;
    const currentStep = stepDescription || this.context.pendingSteps[0] || `Step ${this.context.activeStepIndex + 1}`;

    this.context.completedSteps = [...this.context.completedSteps, currentStep];
    this.context.pendingSteps = this.context.pendingSteps.slice(1);
    this.context.activeStepIndex = nextIndex;

    this.recordObservation(`Completed step: ${currentStep}`, "step_action", { nextIndex });
  }

  /**
   * Produces a structured prompt context block for JARVIS Voice or Cloud Vision models.
   */
  public getStructuredPromptContext(): string {
    const c = this.context;
    return `OBSERVED SCREEN CONTEXT:
- Application: ${c.currentApplication} (${c.epistemicConfidence.application}, confidence: ${Math.round(c.applicationConfidence * 100)}%)
- Language: ${c.detectedProgrammingLanguage} (${c.epistemicConfidence.programmingLanguage})
- Framework: ${c.detectedFramework} (${c.epistemicConfidence.framework})
- Active File: ${c.visibleActiveFile || "None"} (${c.epistemicConfidence.activeFile})
- Project: ${c.visibleProjectName || "Unspecified"}
- Visible Errors: ${c.detectedErrors.length > 0 ? c.detectedErrors.join(" | ") : "None detected"}
- Current Task: ${c.currentDevelopmentTask || "None active"}
- Step: ${c.completedSteps.length > 0 || c.pendingSteps.length > 0 ? `Step ${c.activeStepIndex + 1} (${c.pendingSteps[0] || "In progress"})` : "Not in multi-step mode"}
- Student Question: ${c.lastStudentQuestion || "None"}
${c.visibleCodeSnippet ? `VISIBLE CODE SNIPPET:\n\`\`\`\n${c.visibleCodeSnippet.slice(0, 1500)}\n\`\`\`` : ""}
${c.visibleTerminalOutput ? `TERMINAL OUTPUT:\n\`\`\`\n${c.visibleTerminalOutput.slice(0, 800)}\n\`\`\`` : ""}`;
  }

  /**
   * Resets temporary session context when screen sharing terminates.
   */
  public resetContext(): void {
    this.context = createInitialSessionContext(
      this.context.studentId,
      this.context.studentName,
      this.context.spokenLanguage
    );
    this.notify();
  }
}
