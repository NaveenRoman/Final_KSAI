
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ts = require('typescript');

console.log('================================================================================');
console.log('CODEXA AI — SCREEN MENTOR PHASE 2.5: UNIVERSAL RECOGNITION (STAGE C)');
console.log('================================================================================\n');

let passed = 0;
let failed = 0;

function it(desc, fn) {
  try {
    fn();
    console.log('  PASS: ' + desc);
    passed++;
  } catch (err) {
    console.error('  FAIL: ' + desc);
    console.error('     Error: ' + err.message);
    failed++;
  }
}

function loadTsModule(filePath, mockModules) {
  mockModules = mockModules || {};
  const code = fs.readFileSync(filePath, 'utf-8');
  const compiled = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  const moduleEnv = { exports: {} };
  const fn = new Function('exports', 'require', 'module', compiled);
  fn(
    moduleEnv.exports,
    function(mod) {
      if (mockModules[mod]) return mockModules[mod];
      if (mod.startsWith('.')) {
        const resolvedPath = path.resolve(path.dirname(filePath), mod);
        const resolvedTs = resolvedPath.endsWith('.ts') ? resolvedPath : resolvedPath + '.ts';
        if (fs.existsSync(resolvedTs)) {
          return loadTsModule(resolvedTs, mockModules);
        }
      }
      return require(mod);
    },
    moduleEnv
  );
  return moduleEnv.exports;
}

console.log('TEST 1: Inspecting Universal Recognition Registry Architecture...');
const registryPath = path.join(__dirname, '../src/components/editor/mentor/ide-recognition/universal-registry.ts');
const ideTypesPath = path.join(__dirname, '../src/components/editor/mentor/ide-recognition/types.ts');

it('universal-registry.ts and types.ts exist and define universal data structures', function() {
  assert.ok(fs.existsSync(registryPath), 'universal-registry.ts must exist');
  assert.ok(fs.existsSync(ideTypesPath), 'types.ts must exist');
  const typesContent = fs.readFileSync(ideTypesPath, 'utf-8');
  assert.ok(typesContent.includes('export type DevelopmentDomain'), 'Must export DevelopmentDomain');
  assert.ok(typesContent.includes('export interface UniversalRecognitionResult'), 'Must export UniversalRecognitionResult');
  assert.ok(typesContent.includes('mobile_development'), 'Must include mobile_development domain');
  assert.ok(typesContent.includes('game_development'), 'Must include game_development domain');
  assert.ok(typesContent.includes('ai_data_science'), 'Must include ai_data_science domain');
});

const registryModule = loadTsModule(registryPath);
const APPLICATION_REGISTRY = registryModule.APPLICATION_REGISTRY;
const LANGUAGE_REGISTRY = registryModule.LANGUAGE_REGISTRY;
const FRAMEWORK_REGISTRY = registryModule.FRAMEWORK_REGISTRY;
const classifyWorkspaceEnvironment = registryModule.classifyWorkspaceEnvironment;

it('contains at least 28 registered application profiles with complete metadata', function() {
  assert.ok(APPLICATION_REGISTRY, 'APPLICATION_REGISTRY must be defined');
  const count = APPLICATION_REGISTRY.length;
  console.log('     Total registered profiles: ' + count);
  assert.ok(count >= 28, 'Must register at least 28 application profiles (got ' + count + ')');

  const appNames = APPLICATION_REGISTRY.map(function(a) { return a.displayName; });
  const requiredApps = [
    'Android Studio', 'Microsoft Visual Studio', 'Visual Studio Code', 'Antigravity',
    'IntelliJ IDEA', 'PyCharm', 'Eclipse', 'Xcode', 'Cursor', 'NetBeans', 'Codexa Editor',
    'Jupyter Notebook', 'JupyterLab', 'Google Colab', 'Kaggle Notebooks', 'Anaconda Navigator',
    'Roblox Studio', 'Unity', 'Unreal Engine', 'Godot',
    'GitHub Desktop', 'Postman', 'Docker Desktop', 'PowerShell', 'Command Prompt',
    'Windows Terminal', 'Browser Developer Tools', 'Database Management Tool', 'Unknown IDE'
  ];

  for (const app of requiredApps) {
    assert.ok(appNames.includes(app), 'Profile for ' + app + ' must exist in registry');
  }

  for (const p of APPLICATION_REGISTRY) {
    assert.ok(p.id, 'Profile must have an id');
    assert.ok(p.displayName, 'Profile must have displayName');
    assert.ok(p.category, 'Profile must have a category');
    assert.ok(p.defaultDomain, 'Profile must have a defaultDomain');
    assert.ok(Array.isArray(p.tokens), 'Profile must have tokens array');
  }
});

it('contains 19 programming languages and 35+ frameworks', function() {
  assert.ok(LANGUAGE_REGISTRY.length >= 19, 'Expected >= 19 languages, got ' + LANGUAGE_REGISTRY.length);
  assert.ok(FRAMEWORK_REGISTRY.length >= 35, 'Expected >= 35 frameworks, got ' + FRAMEWORK_REGISTRY.length);

  const langNames = LANGUAGE_REGISTRY.map(function(l) { return l.name; });
  const checkLangs = ['Dart', 'Kotlin', 'Java', 'Python', 'TypeScript', 'JavaScript', 'C#', 'C++', 'Rust', 'Go', 'Lua', 'Swift'];
  for (const l of checkLangs) {
    assert.ok(langNames.includes(l), 'Language ' + l + ' must be registered');
  }

  const fwNames = FRAMEWORK_REGISTRY.map(function(f) { return f.name; });
  const checkFws = ['Flutter', 'Android SDK', 'Jetpack Compose', 'React Native', 'React', 'Next.js', 'Django', 'FastAPI', 'PyTorch', 'TensorFlow'];
  for (const f of checkFws) {
    assert.ok(fwNames.includes(f), 'Framework ' + f + ' must be registered');
  }
});

console.log('\nTEST 2: Validating Visual & Structural Disambiguation...');

it('discriminates between VS Code and Cursor using exclusion and feature tokens', function() {
  // Scenario A: Cursor markers present
  const cursorTokens = ['cursor', 'copilot++', 'composer', '.cursorrules', 'chat with codebase', 'file.ts'];
  const cursorResult = classifyWorkspaceEnvironment({ tokens: cursorTokens });
  assert.strictEqual(cursorResult.applicationName, 'Cursor', 'Must classify as Cursor when cursor markers are present');
  assert.strictEqual(cursorResult.epistemicStatus.application, 'directly_observed');

  // Scenario B: Plain VS Code without Cursor tokens
  const vsCodeTokens = ['visual studio code', 'toggle primary side bar', 'launch.json', 'run and debug'];
  const vsCodeResult = classifyWorkspaceEnvironment({ tokens: vsCodeTokens });
  assert.strictEqual(vsCodeResult.applicationName, 'Visual Studio Code', 'Must classify as VS Code when Cursor markers are absent');
  assert.strictEqual(vsCodeResult.epistemicStatus.application, 'directly_observed');
});

it('discriminates between VS Code and Antigravity', function() {
  const agyTokens = ['antigravity', 'agy', '.gemini/antigravity', 'agent workflow', 'main.py'];
  const agyResult = classifyWorkspaceEnvironment({ tokens: agyTokens });
  assert.strictEqual(agyResult.applicationName, 'Antigravity', 'Must classify as Antigravity when AGY tokens are present');
});

it('discriminates between Android Studio and IntelliJ IDEA', function() {
  const androidTokens = ['android studio', 'androidmanifest.xml', 'logcat', 'device manager', 'build.gradle'];
  const androidResult = classifyWorkspaceEnvironment({ tokens: androidTokens, activeFile: 'AndroidManifest.xml' });
  assert.strictEqual(androidResult.applicationName, 'Android Studio', 'Must classify as Android Studio');
  assert.strictEqual(androidResult.developmentDomain, 'mobile_development');

  const intellijTokens = ['intellij idea', 'project structure', 'pom.xml', 'src/main/java', 'maven'];
  const intellijResult = classifyWorkspaceEnvironment({ tokens: intellijTokens, activeFile: 'pom.xml' });
  assert.strictEqual(intellijResult.applicationName, 'IntelliJ IDEA', 'Must classify as IntelliJ IDEA');
});

it('discriminates between Jupyter Notebook, JupyterLab, and Google Colab', function() {
  const colabTokens = ['google colaboratory', 'colab.research.google.com', 't4 gpu', 'ram / disk'];
  const colabResult = classifyWorkspaceEnvironment({ tokens: colabTokens });
  assert.strictEqual(colabResult.applicationName, 'Google Colab', 'Must classify as Google Colab');
  assert.strictEqual(colabResult.developmentDomain, 'ai_data_science');

  const labTokens = ['jupyterlab', 'launcher', 'kernel session', 'workspace.ipynb'];
  const labResult = classifyWorkspaceEnvironment({ tokens: labTokens });
  assert.strictEqual(labResult.applicationName, 'JupyterLab', 'Must classify as JupyterLab');

  const nbTokens = ['jupyter notebook', 'in [1]:', 'cell type: code', 'run cell'];
  const nbResult = classifyWorkspaceEnvironment({ tokens: nbTokens });
  assert.strictEqual(nbResult.applicationName, 'Jupyter Notebook', 'Must classify as Jupyter Notebook');
});

console.log('\nTEST 3: Validating Decoupled Classification Dimensions...');

it('correctly identifies Android Studio + Dart + Flutter -> mobile_development', function() {
  const tokens = ['android studio', 'logcat', 'flutter run', 'pubspec.yaml', 'statelesswidget', 'main.dart'];
  const result = classifyWorkspaceEnvironment({ tokens: tokens, activeFile: 'lib/main.dart' });
  assert.strictEqual(result.applicationName, 'Android Studio');
  assert.ok(result.programmingLanguages.includes('Dart'), 'Must detect Dart');
  assert.ok(result.frameworks.includes('Flutter'), 'Must detect Flutter');
  assert.strictEqual(result.developmentDomain, 'mobile_development');
});

it('correctly identifies VS Code + Python + FastAPI + PyTorch -> ai_data_science or web_development', function() {
  const tokens = ['visual studio code', 'toggle primary side bar', 'import torch', 'torch.nn', 'fastapi', 'app = fastapi()', 'model.py'];
  const result = classifyWorkspaceEnvironment({ tokens: tokens, activeFile: 'model.py' });
  assert.strictEqual(result.applicationName, 'Visual Studio Code');
  assert.ok(result.programmingLanguages.includes('Python'), 'Must detect Python');
  assert.ok(result.frameworks.includes('PyTorch') || result.frameworks.includes('FastAPI'), 'Must detect Framework');
  assert.ok(
    result.developmentDomain === 'ai_data_science' || result.developmentDomain === 'web_development',
    'Domain was ' + result.developmentDomain
  );
});

it('correctly identifies Roblox Studio + Lua -> game_development', function() {
  const tokens = ['roblox studio', 'explorer', 'workspace.part', 'script.lua'];
  const result = classifyWorkspaceEnvironment({ tokens: tokens, activeFile: 'script.lua' });
  assert.strictEqual(result.applicationName, 'Roblox Studio');
  assert.ok(result.programmingLanguages.includes('Lua'), 'Must detect Lua');
  assert.strictEqual(result.developmentDomain, 'game_development');
});

it('correctly identifies Visual Studio + C# + ASP.NET -> web_development', function() {
  const tokens = ['microsoft visual studio', 'solution explorer', '.sln', 'builder.services', 'program.cs'];
  const result = classifyWorkspaceEnvironment({ tokens: tokens, activeFile: 'Program.cs' });
  assert.strictEqual(result.applicationName, 'Microsoft Visual Studio');
  assert.ok(result.programmingLanguages.includes('C#'), 'Must detect C#');
  assert.ok(result.frameworks.includes('ASP.NET'), 'Must detect ASP.NET');
  assert.strictEqual(result.developmentDomain, 'web_development');
});

console.log('\nTEST 4: Validating Unknown Workspace and Honest Confidence Boundaries...');

it('returns honest Unknown IDE with low confidence for arbitrary non-IDE screens', function() {
  const randomTokens = ['spotify', 'playlist', 'now playing', 'shuffle', 'volume slider'];
  const result = classifyWorkspaceEnvironment({ tokens: randomTokens });
  assert.strictEqual(result.applicationName, 'Unknown IDE');
  assert.ok(result.confidence < 0.65, 'Confidence must be < 0.65 for unknown (got ' + result.confidence + ')');
  assert.strictEqual(result.developmentDomain, 'general_programming');
  assert.strictEqual(result.epistemicStatus.application, 'unknown');
});

console.log('\nTEST 5: Validating Session Context Manager with Stage C Fields...');

const sessionContextFile = path.join(__dirname, '../src/components/editor/mentor/context/session-context.ts');
const sessionContextModule = loadTsModule(sessionContextFile);
const SessionContextManager = sessionContextModule.SessionContextManager;

it('initializes session context with developmentDomain and generationId', function() {
  const mgr = new SessionContextManager('student-test', 'Tester', 'en');
  const ctx = mgr.getContext();
  assert.strictEqual(ctx.developmentDomain, 'general_programming');
  assert.ok(ctx.generationId, 'Must have generationId UUID');
});

it('wipes stale application state on application switch', function() {
  const mgr = new SessionContextManager('student-test', 'Tester', 'en');
  mgr.onApplicationSwitch('Android Studio', 0.92);
  mgr.updateVisibleContent({ activeFile: 'MainActivity.kt', codeSnippet: 'class MainActivity : AppCompatActivity()', terminalOutput: 'BUILD SUCCESSFUL' });
  mgr.setDetectedErrors(['Unresolved reference: findViewById']);

  let ctx = mgr.getContext();
  assert.strictEqual(ctx.currentApplication, 'Android Studio');
  assert.strictEqual(ctx.visibleActiveFile, 'MainActivity.kt');
  assert.strictEqual(ctx.detectedErrors.length, 1);

  const changed = mgr.onApplicationSwitch('Visual Studio Code', 0.95);
  assert.strictEqual(changed, true, 'Application switch should return true');

  ctx = mgr.getContext();
  assert.strictEqual(ctx.currentApplication, 'Visual Studio Code');
  assert.strictEqual(ctx.visibleActiveFile, null, 'Active file must be cleared on app switch');
  assert.strictEqual(ctx.visibleCodeSnippet, '', 'Code snippet must be cleared on app switch');
  assert.strictEqual(ctx.visibleTerminalOutput, '', 'Terminal output must be cleared on app switch');
  assert.strictEqual(ctx.detectedErrors.length, 0, 'Errors must be cleared on app switch');
  assert.strictEqual(ctx.epistemicConfidence.activeFile, 'unknown');
});

console.log('\nTEST 6: Validating Voice Context Serialization & Multilingual Catalog...');

const catalogPath = path.join(__dirname, '../src/components/editor/mentor/voice/multilingual-catalog.ts');
const catalogModule = loadTsModule(catalogPath);
const formatAppAnnouncement = catalogModule.formatAppAnnouncement;

it('formats proactive announcements for Stage C applications in EN, TE, HI', function() {
  const enAnnounce = formatAppAnnouncement('en', 'Android Studio');
  assert.ok(enAnnounce && enAnnounce.includes('Android Studio'), 'English announcement must name Android Studio');

  const teAnnounce = formatAppAnnouncement('te', 'Visual Studio Code');
  assert.ok(teAnnounce && (teAnnounce.includes('Visual Studio Code') || teAnnounce.length > 0), 'Telugu announcement must exist');

  const hiAnnounce = formatAppAnnouncement('hi', 'Roblox Studio');
  assert.ok(hiAnnounce && (hiAnnounce.includes('Roblox Studio') || hiAnnounce.length > 0), 'Hindi announcement must exist');
});

it('formats enriched WebSocket payload with language, framework, domain, active_file, errors', function() {
  const liveClientPath = path.join(__dirname, '../src/components/editor/mentor/voice/jarvis-live-client.ts');
  const liveContent = fs.readFileSync(liveClientPath, 'utf-8');
  assert.ok(liveContent.includes('sendContextUpdate('), 'jarvis-live-client must have sendContextUpdate');
  assert.ok(liveContent.includes('language?: string'), 'sendContextUpdate must accept language');
  assert.ok(liveContent.includes('framework?: string'), 'sendContextUpdate must accept framework');
  assert.ok(liveContent.includes('domain?: string'), 'sendContextUpdate must accept domain');
  assert.ok(liveContent.includes('active_file?: string | null'), 'sendContextUpdate must accept active_file');
  assert.ok(liveContent.includes('errors?: string[]'), 'sendContextUpdate must accept errors');
});

console.log('\n================================================================================');
console.log('CODEXA PHASE 2.5 STAGE C TESTS: ' + passed + ' PASSED, ' + failed + ' FAILED');
console.log('================================================================================\n');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('All Phase 2.5 Stage C tests passed successfully!\n');
  process.exit(0);
}
