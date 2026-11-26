/**
 * Codexa AI — Screen Mentor Phase 2.5 Stage E: Universal Mentoring Types
 * Structured interfaces for domain-specific mentoring, TEACH mode steps,
 * and AUTO CODE proposals with strict execution boundaries.
 */

export type DevelopmentDomain =
  | 'mobile'
  | 'web'
  | 'systems_desktop'
  | 'ai_data'
  | 'gamedev'
  | 'devops_cloud'
  | 'general_programming';

export interface TeachStep {
  stepIndex: number;
  title: string;
  instruction: string;
  codeSnippet?: string;
  verificationCheckpoint: string;
  status: 'pending' | 'active' | 'completed';
}

export interface TeachSession {
  id: string;
  topic: string;
  domain: DevelopmentDomain;
  language: string; // 'en' | 'te' | 'hi'
  targetApplication: string;
  steps: TeachStep[];
  activeStepIndex: number;
  isCompleted: boolean;
  comprehensionQuestion?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export type CodeProposalType = 'feature' | 'bugfix' | 'refactoring' | 'tests';

export interface CodeProposal {
  id: string;
  title: string;
  proposalType: CodeProposalType;
  targetFile: string;
  description: string;
  explanation: {
    en: string;
    te: string;
    hi: string;
  };
  diffBefore: string;
  diffAfter: string;
  requiredDependencies: string[];
  potentialRisks: string[];
  executionBoundaryNotice: string;
  copiedToClipboard: boolean;
  createdAt: number;
}
