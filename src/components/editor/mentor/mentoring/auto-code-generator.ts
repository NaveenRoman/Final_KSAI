/**
 * Codexa AI — Screen Mentor Phase 2.5 Stage E: AUTO CODE Mode Generator
 * Generates transparent code proposals with before/after diffs, multi-lingual
 * explanations (EN, TE, HI), dependency declarations, and strict execution boundaries.
 *
 * Guarantees zero automatic filesystem modification, zero background shell execution,
 * and student-controlled copy verification.
 */

import { CodeProposal, CodeProposalType } from './types';

export const STRICT_EXECUTION_BOUNDARY_NOTICE =
  'STRICT EXECUTION BOUNDARY: Codexa will NEVER silently modify, delete, or overwrite local project files, execute unapproved shell commands, or automate mouse/keyboard actions. All code proposals must be manually reviewed and copied by you.';

export class AutoCodeGenerator {
  public static generateProposal(params: {
    title: string;
    proposalType: CodeProposalType;
    targetFile: string;
    diffBefore: string;
    diffAfter: string;
    requiredDependencies?: string[];
    potentialRisks?: string[];
    language?: 'en' | 'te' | 'hi';
  }): CodeProposal {
    const id = `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const lang = params.language || 'en';

    const explanation = {
      en: `Proposed ${params.proposalType} for ${params.targetFile}. Review the diff before applying.`,
      te: `${params.targetFile} కోసం సూచించిన ${params.proposalType}. దయచేసి మార్పులను పరిశీలించండి.`,
      hi: `${params.targetFile} के लिए प्रस्तावित ${params.proposalType}। कृपया लागू करने से पहले अंतर की समीक्षा करें।`
    };

    return {
      id,
      title: params.title,
      proposalType: params.proposalType,
      targetFile: params.targetFile,
      description: explanation[lang],
      explanation,
      diffBefore: params.diffBefore,
      diffAfter: params.diffAfter,
      requiredDependencies: params.requiredDependencies || [],
      potentialRisks: params.potentialRisks || [
        'Review variable scopes to prevent naming collisions.',
        'Ensure build dependencies are installed before compiling.'
      ],
      executionBoundaryNotice: STRICT_EXECUTION_BOUNDARY_NOTICE,
      copiedToClipboard: false,
      createdAt: Date.now()
    };
  }

  public static formatDiffDisplay(proposal: CodeProposal): string {
    return [
      `--- a/${proposal.targetFile}`,
      `+++ b/${proposal.targetFile}`,
      '@@ -1,0 +1,0 @@',
      proposal.diffBefore.split('\n').map(l => `- ${l}`).join('\n'),
      proposal.diffAfter.split('\n').map(l => `+ ${l}`).join('\n')
    ].join('\n');
  }

  public static markCopied(proposal: CodeProposal): CodeProposal {
    return {
      ...proposal,
      copiedToClipboard: true
    };
  }
}
