/**
 * Codexa AI — Screen Mentor Phase 2.5 Stage D: Proactive Developer Coach
 * Manages error lifecycle tracking, deduplication, anti-distraction cooldowns,
 * quiet/snooze modes, and generates multilingual interventions (EN, TE, HI).
 */

import {
  DetectedError,
  ErrorResolutionStatus,
  ProactiveCoachingConfig,
  ProactiveIntervention
} from './types';

export class ProactiveCoach {
  private activeErrors = new Map<string, DetectedError>();
  private resolvedErrors = new Map<string, DetectedError>();
  private announcedFingerprints = new Set<string>();
  private interventionHistory: ProactiveIntervention[] = [];
  private lastInterventionTime = 0;

  private config: ProactiveCoachingConfig = {
    minCooldownMs: 45000, // 45 seconds between proactive voice interruptions
    minObservationConfirmation: 2, // at least 2 observations for non-critical
    quietMode: false,
    snoozeUntil: 0
  };

  constructor(initialConfig?: Partial<ProactiveCoachingConfig>) {
    if (initialConfig) {
      this.config = { ...this.config, ...initialConfig };
    }
  }

  public setQuietMode(quiet: boolean): void {
    this.config.quietMode = quiet;
  }

  public isQuietMode(): boolean {
    return this.config.quietMode;
  }

  public snooze(minutes: number): void {
    this.config.snoozeUntil = Date.now() + minutes * 60 * 1000;
  }

  public isSnoozed(): boolean {
    return Date.now() < this.config.snoozeUntil;
  }

  public getActiveErrors(): DetectedError[] {
    return Array.from(this.activeErrors.values());
  }

  public getResolvedErrors(): DetectedError[] {
    return Array.from(this.resolvedErrors.values());
  }

  public getInterventions(): ProactiveIntervention[] {
    return [...this.interventionHistory];
  }

  public acknowledgeError(fingerprint: string): void {
    const error = this.activeErrors.get(fingerprint);
    if (error && error.status === 'detected') {
      error.status = 'acknowledged';
    }
  }

  public updateErrorStatus(fingerprint: string, status: ErrorResolutionStatus, evidence?: string): void {
    const error = this.activeErrors.get(fingerprint);
    if (error) {
      error.status = status;
      if (evidence) error.resolutionEvidence = evidence;
      if (status === 'verified_resolved') {
        this.activeErrors.delete(fingerprint);
        this.resolvedErrors.set(fingerprint, error);
      }
    }
  }

  /**
   * Primary observation loop processor.
   * Feeds frame errors and raw lines to detect new errors, track visibility,
   * verify resolutions with corroborating evidence, and trigger interventions.
   */
  public processObservation(
    detectedInFrame: DetectedError[],
    rawTextLines: string[] = [],
    isStudentSpeaking = false
  ): {
    newErrors: DetectedError[];
    resolvedErrors: DetectedError[];
    intervention: ProactiveIntervention | null;
  } {
    const now = Date.now();
    const frameFingerprints = new Set(detectedInFrame.map((e) => e.fingerprint));
    const newErrors: DetectedError[] = [];
    const justResolved: DetectedError[] = [];

    // 1. Ingest / update detected errors
    for (const error of detectedInFrame) {
      if (this.activeErrors.has(error.fingerprint)) {
        const existing = this.activeErrors.get(error.fingerprint)!;
        existing.lastObservedAt = now;
        existing.observationCount += 1;
        // If it was no_longer_visible or investigating, keep tracking
        if (existing.status === 'no_longer_visible') {
          existing.status = 'detected';
        }
      } else {
        // Brand new error
        this.activeErrors.set(error.fingerprint, error);
        newErrors.push(error);
      }
    }

    // 2. Mark errors not in this frame as no_longer_visible (disappearing != resolved)
    for (const [fp, error] of this.activeErrors.entries()) {
      if (!frameFingerprints.has(fp)) {
        if (error.status === 'detected' || error.status === 'acknowledged') {
          error.status = 'no_longer_visible';
        }
      }
    }

    // 3. Inspect raw text for genuine corroborating resolution evidence
    const resolutionEvidence = this.findResolutionEvidence(rawTextLines);
    if (resolutionEvidence) {
      for (const [fp, error] of this.activeErrors.entries()) {
        if (error.status === 'no_longer_visible' || error.status === 'detected') {
          error.status = 'verified_resolved';
          error.resolutionEvidence = resolutionEvidence;
          this.activeErrors.delete(fp);
          this.resolvedErrors.set(fp, error);
          justResolved.push(error);
        }
      }
    }

    // 4. Proactive intervention anti-distraction evaluation
    let intervention: ProactiveIntervention | null = null;
    const canIntervene =
      !isStudentSpeaking &&
      !this.config.quietMode &&
      !this.isSnoozed() &&
      now - this.lastInterventionTime >= this.config.minCooldownMs;

    if (canIntervene) {
      // Find candidate error to announce
      const candidate = this.selectInterventionCandidate();
      if (candidate) {
        candidate.proactiveAnnounced = true;
        this.announcedFingerprints.add(candidate.fingerprint);
        this.lastInterventionTime = now;

        const announcementText = this.generateMultilingualAnnouncement(candidate);
        const { headline, advice, action } = this.generatePedagogicalAdvice(candidate);

        intervention = {
          error: candidate,
          announcementText,
          headline,
          pedagogicalAdvice: advice,
          suggestedAction: action
        };

        this.interventionHistory.push(intervention);
      }
    }

    return {
      newErrors,
      resolvedErrors: justResolved,
      intervention
    };
  }

  private selectInterventionCandidate(): DetectedError | null {
    const candidates = Array.from(this.activeErrors.values()).filter((e) => {
      if (this.announcedFingerprints.has(e.fingerprint)) return false;
      if (e.status === 'no_longer_visible' || e.status === 'verified_resolved') return false;

      // Critical severity: immediate after 1 observation
      if (e.severity === 'critical') return e.observationCount >= 1;

      // Error/warning: require confirmation
      if (e.severity === 'error') {
        return (
          e.observationCount >= this.config.minObservationConfirmation ||
          e.evidenceSource === 'terminal' ||
          e.evidenceSource === 'logcat' ||
          e.evidenceSource === 'build_output'
        );
      }
      return false;
    });

    if (candidates.length === 0) return null;

    // Sort by severity (critical > error > warning) then confidence
    candidates.sort((a, b) => {
      const severityScore = (s: string) => (s === 'critical' ? 4 : s === 'error' ? 3 : s === 'warning' ? 2 : 1);
      const diff = severityScore(b.severity) - severityScore(a.severity);
      if (diff !== 0) return diff;
      return b.confidence - a.confidence;
    });

    return candidates[0];
  }

  private findResolutionEvidence(lines: string[]): string | null {
    const fullText = lines.join('\n');
    if (/BUILD SUCCESSFUL in \d+/i.test(fullText)) {
      return 'Gradle BUILD SUCCESSFUL observed in build output';
    }
    if (/Compiled successfully/i.test(fullText)) {
      return 'Compiler reported Compiled successfully';
    }
    if (/Process finished with exit code 0/i.test(fullText)) {
      return 'Process terminated cleanly with exit code 0';
    }
    if (/(?:Found 0 errors|0 errors, 0 warnings)/i.test(fullText)) {
      return 'Analyzer confirmed 0 errors';
    }
    return null;
  }

  private generateMultilingualAnnouncement(error: DetectedError): { en: string; te: string; hi: string } {
    const appLower = error.application.toLowerCase();
    const rawLower = error.rawMessage.toLowerCase();

    // 1. Android Studio Gradle build failure (Strict prompt requirement)
    if (
      (appLower.includes('android') || appLower.includes('gradle')) &&
      (error.category === 'build_failure' || rawLower.includes('execution failed for task') || rawLower.includes('could not resolve'))
    ) {
      return {
        en: 'I noticed a Gradle build failure in Android Studio. Would you like me to explain the dependency conflict?',
        te: 'Android Studio లో Gradle బిల్డ్ లోపం గమనించాను. డిపెండెన్సీ సమస్యను వివరించమంటారా?',
        hi: 'मैंने Android Studio में Gradle बिल्ड विफलता देखी है। क्या आप चाहते हैं कि मैं निर्भरता समस्या समझाऊं?'
      };
    }

    // 2. Flutter dependency error (Strict prompt requirement)
    if (
      (appLower.includes('flutter') || error.framework.toLowerCase().includes('flutter')) &&
      (error.category === 'dependency_error' || rawLower.includes('pubspec') || rawLower.includes('resolution failed'))
    ) {
      return {
        en: 'A Flutter dependency error occurred while resolving packages. I can help you fix pubspec.yaml.',
        te: 'ప్యాకేజీలను పరిష్కరించేటప్పుడు Flutter డిపెండెన్సీ లోపం సంభవించింది. pubspec.yaml ని సరిచేయడంలో నేను సహాయం చేయగలను.',
        hi: 'पैकेज हल करते समय एक Flutter निर्भरता त्रुटि हुई। मैं pubspec.yaml को ठीक करने में आपकी मदद कर सकता हूँ।'
      };
    }

    // Category-specific announcements
    if (error.category === 'compiler_error' || error.category === 'type_error') {
      const loc = error.file ? `${error.file}${error.line ? ` at line ${error.line}` : ''}` : error.application;
      return {
        en: `I noticed a compilation error in ${loc}. Would you like me to guide you through fixing it?`,
        te: `${loc} లో కంపైలర్ లోపం గమనించాను. దీనిని సరిచేయడంలో సహాయం చేయమంటారా?`,
        hi: `${loc} में एक कंपाइलर त्रुटि देखी गई है। क्या आप इसे ठीक करने में मार्गदर्शन चाहते हैं?`
      };
    }

    if (error.category === 'runtime_exception') {
      return {
        en: `A runtime exception occurred in ${error.application}: ${error.summary}. I can help you debug the stack trace.`,
        te: `${error.application} లో రన్‌టైమ్ ఎక్సెప్షన్ సంభవించింది: ${error.summary}. డీబగ్ చేయడంలో నేను సహాయం చేయగలను.`,
        hi: `${error.application} में एक रनटाइम अपवाद हुआ: ${error.summary}। मैं स्टैक ट्रेस डिबग करने में मदद कर सकता हूँ।`
      };
    }

    if (error.category === 'layout_overflow') {
      return {
        en: `I detected a UI layout overflow in ${error.application}. I can show you how to wrap it in a scrollable widget.`,
        te: `${error.application} లో UI లేఅవుట్ ఓవర్‌ఫ్లో గమనించాను. స్క్రోల్ విడ్జెట్ ఉపయోగించడంలో సహాయం చేయమంటారా?`,
        hi: `${error.application} में UI लेआउट ओवरफ्लो देखा गया है। क्या आप इसे स्क्रॉल करने योग्य विजेट में बदलना चाहते हैं?`
      };
    }

    // Generic fallback
    return {
      en: `I noticed an issue in ${error.application}: ${error.summary}. Would you like assistance?`,
      te: `${error.application} లో ఒక సమస్య గమనించాను: ${error.summary}. సహాయం కావాలా?`,
      hi: `${error.application} में एक समस्या देखी गई: ${error.summary}। क्या आपको सहायता चाहिए?`
    };
  }

  private generatePedagogicalAdvice(error: DetectedError): {
    headline: string;
    advice: string;
    action: 'teach' | 'autocode' | 'explain';
  } {
    if (error.category === 'dependency_error' || error.category === 'build_failure') {
      return {
        headline: `${error.application}: ${error.summary}`,
        advice: error.suggestedFix || 'Check project build configurations, sync dependencies, and inspect Gradle/package logs.',
        action: 'teach'
      };
    }
    if (error.category === 'syntax_error' || error.category === 'type_error') {
      return {
        headline: `Syntax/Type Mismatch: ${error.summary}`,
        advice: error.suggestedFix || 'Review parameter types and ensure language constructs are properly closed.',
        action: 'autocode'
      };
    }
    return {
      headline: `${error.category.replace('_', ' ').toUpperCase()}: ${error.summary}`,
      advice: error.suggestedFix || 'Inspect the error coordinates and stack trace to determine the root cause.',
      action: 'explain'
    };
  }
}
