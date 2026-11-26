/**
 * Codexa AI — Screen Mentor Phase 2.5 Stage D: Universal Error Detector
 * High-precision error recognition engine across 20+ software development
 * environments, compilers, runtimes, package managers, and terminals.
 *
 * Implements deterministic FNV-1a fingerprinting, genuine coordinate extraction
 * (never fabricated), and categorization.
 */

import { DetectedError, ErrorCategory, ErrorSeverity } from './types';

export function hashString(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return 'fnv1a-' + (hash >>> 0).toString(16).padStart(8, '0');
}

export function parseFileCoordinates(line: string): { file: string | null; line: number | null; column: number | null } {
  // Kotlin e: /path/File.kt: (12, 34): or e: C:/path/File.kt: (12, 34):
  const kotlinMatch = line.match(/(?:e:\s*)?((?:[a-zA-Z]:[\\/])?[a-zA-Z0-9_./\\-]+\.[a-zA-Z0-9]+):\s*\(([0-9]+),\s*([0-9]+)\)/);
  if (kotlinMatch) {
    return { file: kotlinMatch[1], line: parseInt(kotlinMatch[2], 10), column: parseInt(kotlinMatch[3], 10) };
  }
  // Python File "path", line 12
  const pyMatch = line.match(/File\s+["']([^"']+)["'],\s+line\s+(\d+)/);
  if (pyMatch) {
    return { file: pyMatch[1], line: parseInt(pyMatch[2], 10), column: null };
  }
  // C# / MSVC path(12,34)
  const parenMatch = line.match(/((?:[a-zA-Z]:[\\/])?[a-zA-Z0-9_./\\-]+\.[a-zA-Z0-9]+)\(([0-9]+)(?:,\s*([0-9]+))?\)/);
  if (parenMatch) {
    return { file: parenMatch[1], line: parseInt(parenMatch[2], 10), column: parenMatch[3] ? parseInt(parenMatch[3], 10) : null };
  }
  // Standard colon path:12:34 or path:12
  const colonMatch = line.match(/((?:[a-zA-Z]:[\\/])?[a-zA-Z0-9_./\\-]+\.[a-zA-Z0-9]+):([0-9]+)(?::([0-9]+))?/);
  if (colonMatch) {
    return { file: colonMatch[1], line: parseInt(colonMatch[2], 10), column: colonMatch[3] ? parseInt(colonMatch[3], 10) : null };
  }
  return { file: null, line: null, column: null };
}

export interface ErrorPatternDef {
  id: string;
  source: 'terminal' | 'logcat' | 'problems_panel' | 'editor_gutter' | 'ocr' | 'build_output';
  category: ErrorCategory;
  severity: ErrorSeverity;
  regex: RegExp;
  extractSummary: (match: RegExpMatchArray, line: string) => string;
  suggestedFix?: (match: RegExpMatchArray) => string;
}

export const ERROR_PATTERNS: ErrorPatternDef[] = [
  // 1. Android Logcat
  {
    id: 'android_logcat_fatal',
    source: 'logcat',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /FATAL EXCEPTION:\s*([^\r\n]+)|Process:\s*([a-zA-Z0-9_.]+).*?PID:\s*(\d+)/i,
    extractSummary: (m) => `Android Fatal Exception in ${m[1] || m[2] || 'app'}`,
    suggestedFix: () => 'Inspect Android Logcat stack trace to locate the crashing component or unhandled exception.'
  },
  {
    id: 'android_logcat_npe',
    source: 'logcat',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /java\.lang\.NullPointerException:\s*([^\r\n]*)/i,
    extractSummary: (m) => `Android NullPointerException: ${m[1] || 'Attempt to invoke virtual method on a null object reference'}`,
    suggestedFix: () => 'Add null-safety checks or verify initialization before accessing object references.'
  },

  // 2. Gradle / AGP Build
  {
    id: 'gradle_task_failed',
    source: 'build_output',
    category: 'build_failure',
    severity: 'critical',
    regex: /> Execution failed for task ['"]([^'"]+)['"]/i,
    extractSummary: (m) => `Gradle build failed at task ${m[1]}`,
    suggestedFix: () => 'Review task compiler output above or run with --stacktrace to inspect the root failure.'
  },
  {
    id: 'gradle_dep_unresolved',
    source: 'build_output',
    category: 'dependency_error',
    severity: 'error',
    regex: /> Could not resolve (?:all )?(?:artifacts|dependencies|files) for configuration ['"]([^'"]+)['"]/i,
    extractSummary: (m) => `Gradle could not resolve dependencies for ${m[1]}`,
    suggestedFix: () => 'Check repository declarations (mavenCentral, google) in build.gradle and verify dependency coordinates.'
  },

  // 3. Kotlin / Java Compiler
  {
    id: 'kotlin_compiler_error',
    source: 'build_output',
    category: 'compiler_error',
    severity: 'error',
    regex: /e:\s*([^\r\n]+?):\s*\(([0-9]+),\s*([0-9]+)\):\s*([^\r\n]+)/,
    extractSummary: (m) => `Kotlin error: ${m[4]}`,
    suggestedFix: (m) => `Fix compilation issue in ${m[1]} at line ${m[2]}.`
  },
  {
    id: 'javac_compiler_error',
    source: 'build_output',
    category: 'compiler_error',
    severity: 'error',
    regex: /([^\r\n]+?\.java):(\d+):\s*error:\s*([^\r\n]+)/,
    extractSummary: (m) => `Java compilation error: ${m[3]}`,
    suggestedFix: (m) => `Check type and syntax definitions in ${m[1]} at line ${m[2]}.`
  },

  // 4. Flutter / Dart
  {
    id: 'flutter_renderflex_overflow',
    source: 'terminal',
    category: 'layout_overflow',
    severity: 'warning',
    regex: /A RenderFlex overflowed by ([0-9.]+) pixels on the ([a-z]+)/i,
    extractSummary: (m) => `Flutter RenderFlex overflowed by ${m[1]} pixels on the ${m[2]} edge`,
    suggestedFix: () => 'Wrap overflowing widgets in Expanded, Flexible, or SingleChildScrollView.'
  },
  {
    id: 'flutter_late_init',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /LateInitializationError:\s*Field ['"]([^'"]+)['"] has not been initialized/i,
    extractSummary: (m) => `Dart LateInitializationError: '${m[1]}' accessed before initialization`,
    suggestedFix: (m) => `Initialize late field '${m[1]}' in initState or assign before accessing.`
  },
  {
    id: 'flutter_nosuchmethod',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /NoSuchMethodError:\s*The method ['"]([^'"]+)['"] was called on null/i,
    extractSummary: (m) => `Dart NoSuchMethodError: Called '${m[1]}' on null`,
    suggestedFix: () => 'Use null-aware operator (?.) or verify that the target object is not null.'
  },

  // 5. Visual Studio / VS Code C#
  {
    id: 'csharp_compiler_error',
    source: 'problems_panel',
    category: 'compiler_error',
    severity: 'error',
    regex: /error\s+(CS\d+):\s*([^\r\n]+)/i,
    extractSummary: (m) => `C# ${m[1]}: ${m[2]}`,
    suggestedFix: (m) => `Review ${m[1]} documentation and add missing using directives or project references.`
  },

  // 6. .NET Runtime
  {
    id: 'dotnet_null_reference',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /System\.NullReferenceException:\s*([^\r\n]*)/i,
    extractSummary: (m) => `System.NullReferenceException: ${m[1] || 'Object reference not set to an instance of an object'}`,
    suggestedFix: () => 'Check variable for null or use null-conditional operator (?.) before member invocation.'
  },

  // 7. TypeScript / JavaScript Compiler & Lint
  {
    id: 'typescript_compiler_error',
    source: 'problems_panel',
    category: 'type_error',
    severity: 'error',
    regex: /error\s+(TS\d+):\s*([^\r\n]+)/i,
    extractSummary: (m) => `TypeScript ${m[1]}: ${m[2]}`,
    suggestedFix: () => 'Align TypeScript types or provide appropriate type assertion / narrowing.'
  },
  {
    id: 'javascript_syntax_error',
    source: 'terminal',
    category: 'syntax_error',
    severity: 'error',
    regex: /SyntaxError:\s*([^\r\n]+)/i,
    extractSummary: (m) => `SyntaxError: ${m[1]}`,
    suggestedFix: () => 'Check for mismatched brackets, unclosed quotes, or invalid syntax keywords.'
  },

  // 8. Python Tracebacks & Exceptions
  {
    id: 'python_traceback_exception',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /(?:Traceback \(most recent call last\):[\s\S]*?)?([A-Za-z]+Error|[A-Za-z]+Exception):\s*([^\r\n]*)/,
    extractSummary: (m) => `Python ${m[1]}: ${m[2]}`,
    suggestedFix: (m) => `Resolve ${m[1]} in your Python code.`
  },
  {
    id: 'python_modulenotfound',
    source: 'terminal',
    category: 'dependency_error',
    severity: 'error',
    regex: /ModuleNotFoundError:\s*No module named ['"]([^'"]+)['"]/i,
    extractSummary: (m) => `Python missing module: '${m[1]}'`,
    suggestedFix: (m) => `Run 'pip install ${m[1]}' in your virtual environment.`
  },
  {
    id: 'python_indentation',
    source: 'terminal',
    category: 'syntax_error',
    severity: 'error',
    regex: /IndentationError:\s*([^\r\n]+)/i,
    extractSummary: (m) => `IndentationError: ${m[1]}`,
    suggestedFix: () => 'Ensure consistent indentation (4 spaces) throughout Python blocks.'
  },

  // 9. Django & FastAPI
  {
    id: 'django_improperly_configured',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /django\.core\.exceptions\.ImproperlyConfigured:\s*([^\r\n]+)/i,
    extractSummary: (m) => `Django Configuration Error: ${m[1]}`,
    suggestedFix: () => 'Update settings.py with required configuration parameters and secrets.'
  },
  {
    id: 'fastapi_http_exception',
    source: 'terminal',
    category: 'api_http_error',
    severity: 'error',
    regex: /(?:fastapi\.exceptions\.)?HTTPException:\s*(\d{3}):\s*([^\r\n]+)/i,
    extractSummary: (m) => `FastAPI HTTP ${m[1]}: ${m[2]}`,
    suggestedFix: () => 'Check request payload against endpoint schemas and validation rules.'
  },

  // 10. Next.js & React
  {
    id: 'nextjs_hydration_error',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'error',
    regex: /Hydration failed because the (?:initial UI|server-rendered HTML) does not match/i,
    extractSummary: () => 'Next.js / React Hydration Mismatch',
    suggestedFix: () => 'Ensure SSR HTML matches client render; avoid window or localStorage reads during initial render.'
  },

  // 11. Browser Console
  {
    id: 'browser_uncaught_typeerror',
    source: 'ocr',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /Uncaught TypeError:\s*Cannot read propert(?:y|ies) of (?:null|undefined)(?: \(reading ['"]([^'"]+)['"]\))?/i,
    extractSummary: (m) => `Uncaught TypeError: Cannot read property '${m[1] || 'property'}' of null/undefined`,
    suggestedFix: () => 'Check whether object exists before accessing its properties using optional chaining (?.).'
  },

  // 12. HTTP 5xx / 4xx API Errors
  {
    id: 'http_api_error',
    source: 'terminal',
    category: 'api_http_error',
    severity: 'error',
    regex: /(?:GET|POST|PUT|DELETE|PATCH)\s+([^\s]+)\s+(5\d{2}|4\d{2})\s*(.*)/i,
    extractSummary: (m) => `HTTP ${m[2]} on ${m[1]}${m[3] ? ' - ' + m[3] : ''}`,
    suggestedFix: (m) => m[2].startsWith('5') ? 'Inspect backend server logs for internal unhandled exception.' : 'Verify request authentication, parameters, and endpoint URL.'
  },

  // 13. SQL & Database
  {
    id: 'sql_database_error',
    source: 'terminal',
    category: 'database_error',
    severity: 'error',
    regex: /(?:syntax error at or near ['"]([^'"]+)['"]|relation ['"]([^'"]+)['"] does not exist|ER_NO_SUCH_TABLE|sqlite3\.OperationalError:\s*([^\r\n]+))/i,
    extractSummary: (m) => `Database error: ${m[1] ? 'Syntax near ' + m[1] : (m[2] ? 'Missing relation ' + m[2] : (m[3] || 'DB Operational error'))}`,
    suggestedFix: () => 'Run migrations or verify schema table and column names.'
  },

  // 14. Docker Container
  {
    id: 'docker_container_failed',
    source: 'terminal',
    category: 'container_error',
    severity: 'critical',
    regex: /(?:Exited \(([1-9]\d*)\)|Error response from daemon:\s*([^\r\n]+)|exec user process caused:\s*no such file or directory)/i,
    extractSummary: (m) => `Docker error: ${m[1] ? 'Container exited with code ' + m[1] : (m[2] || 'Container execution failure')}`,
    suggestedFix: () => 'Inspect Docker logs via docker logs <id> or check ENTRYPOINT executable path and permissions.'
  },

  // 15. Unity / Unreal Engine
  {
    id: 'game_engine_error',
    source: 'ocr',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /(?:PackagingResults:\s*Error:\s*([^\r\n]+)|NullReferenceException:\s*Object reference not set to an instance)/i,
    extractSummary: (m) => `Game engine error: ${m[1] || 'NullReferenceException'}`,
    suggestedFix: () => 'Check Unity/Unreal console output and inspect object references in Inspector.'
  },

  // 16. Roblox Luau
  {
    id: 'roblox_luau_error',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /([A-Za-z0-9_.]+):(\d+):\s*attempt to index nil with ['"]?([a-zA-Z0-9_]+)['"]?/i,
    extractSummary: (m) => `Luau error at ${m[1]}:${m[2]}: attempt to index nil with '${m[3]}'`,
    suggestedFix: (m) => `Verify that instance in ${m[1]} exists before indexing '${m[3]}'.`
  },

  // 17. Jupyter / Colab
  {
    id: 'jupyter_nameerror',
    source: 'ocr',
    category: 'runtime_exception',
    severity: 'error',
    regex: /NameError:\s*name ['"]([^'"]+)['"] is not defined/i,
    extractSummary: (m) => `Jupyter NameError: name '${m[1]}' is not defined`,
    suggestedFix: (m) => `Run the cell where '${m[1]}' is defined or import it.`
  },
  {
    id: 'cuda_oom',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /CUDA out of memory\.\s*Tried to allocate/i,
    extractSummary: () => 'CUDA Out of Memory (OOM)',
    suggestedFix: () => 'Reduce batch size, use torch.cuda.empty_cache(), or use gradient accumulation.'
  },

  // 18. Dependency & Package Manager
  {
    id: 'npm_resolve_error',
    source: 'terminal',
    category: 'dependency_error',
    severity: 'error',
    regex: /npm ERR! (?:code ([A-Z0-9_]+))?\s*([^\r\n]+)/i,
    extractSummary: (m) => `npm error ${m[1] ? '(' + m[1] + ')' : ''}: ${m[2]}`,
    suggestedFix: () => 'Try running with --legacy-peer-deps or check package.json compatibility.'
  },
  {
    id: 'pip_no_distribution',
    source: 'terminal',
    category: 'dependency_error',
    severity: 'error',
    regex: /ERROR:\s*No matching distribution found for ([^\r\n]+)/i,
    extractSummary: (m) => `pip: No matching distribution for ${m[1]}`,
    suggestedFix: (m) => `Check spelling of '${m[1]}' and verify Python version compatibility.`
  },

  // 19. Git Merge Conflicts
  {
    id: 'git_merge_conflict',
    source: 'terminal',
    category: 'merge_conflict',
    severity: 'error',
    regex: /CONFLICT \(content\):\s*Merge conflict in ([^\r\n]+)/i,
    extractSummary: (m) => `Git merge conflict in ${m[1]}`,
    suggestedFix: (m) => `Open ${m[1]}, resolve conflict markers (<<<<<<<, =======, >>>>>>>), and stage changes.`
  },

  // 20. Rust Compiler
  {
    id: 'rust_compiler_error',
    source: 'terminal',
    category: 'compiler_error',
    severity: 'error',
    regex: /error\[(E\d{4})\]:\s*([^\r\n]+)/i,
    extractSummary: (m) => `Rust ${m[1]}: ${m[2]}`,
    suggestedFix: (m) => `Run 'rustc --explain ${m[1]}' for detailed compiler diagnostic.`
  },

  // 21. Go Panic / Compiler
  {
    id: 'go_panic_error',
    source: 'terminal',
    category: 'runtime_exception',
    severity: 'critical',
    regex: /panic:\s*runtime error:\s*([^\r\n]+)/i,
    extractSummary: (m) => `Go panic: ${m[1]}`,
    suggestedFix: () => 'Inspect stack trace below panic to locate boundary violation or nil pointer.'
  },

  // 22. C / C++ Compiler
  {
    id: 'cpp_compiler_error',
    source: 'build_output',
    category: 'compiler_error',
    severity: 'error',
    regex: /(?:fatal error:\s*['"]?([^'"\r\n]+)['"]?:\s*No such file or directory|undefined reference to ['"]?([a-zA-Z0-9_]+)['"]?)/i,
    extractSummary: (m) => m[1] ? `C/C++ missing header: ${m[1]}` : `C/C++ undefined reference to ${m[2]}`,
    suggestedFix: (m) => m[1] ? 'Install required dev headers or check -I include paths.' : `Check linker flags (-l) or ensure implementation of ${m[2]} is linked.`
  }
];

export function detectErrorsFromText(
  textOrLines: string | string[],
  context?: { application?: string; language?: string; framework?: string }
): DetectedError[] {
  const lines = Array.isArray(textOrLines) ? textOrLines : textOrLines.split(/\r?\n/);
  const detected: DetectedError[] = [];
  const now = Date.now();
  const seenFingerprints = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    for (const pattern of ERROR_PATTERNS) {
      const match = line.match(pattern.regex);
      if (match) {
        // Extract genuine file coordinates if visible on this line
        const coords = parseFileCoordinates(line);

        const summary = pattern.extractSummary(match, line);
        const fix = pattern.suggestedFix ? pattern.suggestedFix(match) : null;

        const app = context?.application || 'Universal';
        const lang = context?.language || 'Unknown';
        const framework = context?.framework || 'Universal';

        // Deterministic FNV-1a fingerprint based on pattern ID, app, file, line, and matched message
        const fingerprintBasis = `${pattern.id}:${app}:${coords.file || ''}:${coords.line || ''}:${summary.toLowerCase().trim()}`;
        const fingerprint = hashString(fingerprintBasis);

        if (!seenFingerprints.has(fingerprint)) {
          seenFingerprints.add(fingerprint);
          detected.push({
            fingerprint,
            application: app,
            language: lang,
            framework,
            rawMessage: line,
            summary,
            file: coords.file,
            line: coords.line,
            column: coords.column,
            category: pattern.category,
            severity: pattern.severity,
            confidence: 0.95,
            evidenceSource: pattern.source,
            firstObservedAt: now,
            lastObservedAt: now,
            observationCount: 1,
            status: 'detected',
            resolutionEvidence: null,
            suggestedFix: fix,
            proactiveAnnounced: false
          });
        }
        break; // Match highest priority pattern for this line
      }
    }
  }

  return detected;
}
