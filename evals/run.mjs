#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EVALS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(EVALS_DIR, '..');
const SCENARIOS_DIR = path.join(EVALS_DIR, 'scenarios');
const TRIGGERS_FILE = path.join(EVALS_DIR, 'triggers.json');
const SKILLS_DIR = path.join(REPO_ROOT, 'skills');
const HARNESS_META_FILES = new Set(['PROMPT.md', '.gitignore']);

function loadAllScenarios() {
  const entries = fs.readdirSync(SCENARIOS_DIR, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => loadScenario(entry.name))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function loadScenario(scenarioId) {
  const dir = path.join(SCENARIOS_DIR, scenarioId);
  const jsonPath = path.join(dir, 'scenario.json');
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Scenario not found: ${scenarioId} (expected ${jsonPath})`);
  }
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  return { ...data, dir, fixtureDir: path.join(dir, 'fixture') };
}

function loadTriggers() {
  if (!fs.existsSync(TRIGGERS_FILE)) return [];
  return JSON.parse(fs.readFileSync(TRIGGERS_FILE, 'utf8'));
}

function runShell(command, cwd) {
  try {
    const stdout = execSync(command, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, stdout, stderr: '' };
  } catch (err) {
    return {
      ok: false,
      stdout: err.stdout?.toString() ?? '',
      stderr: err.stderr?.toString() ?? err.message,
    };
  }
}

function cmdList() {
  const scenarios = loadAllScenarios();
  console.log(`Found ${scenarios.length} evaluation scenarios:\n`);
  for (const s of scenarios) {
    console.log(`- ${s.id} [${s.skills.join(', ')}]`);
    console.log(`  ${s.title}`);
    console.log(`  Checks: ${s.checks.length} automated | ${s.rubric.length} rubric criteria`);
  }
}

function cmdTriggers(asJson) {
  const triggers = loadTriggers();
  if (asJson) {
    console.log(JSON.stringify(triggers, null, 2));
    return;
  }
  console.log(`Found ${triggers.length} trigger & routing cases:\n`);
  for (const t of triggers) {
    const skills = t.expectedSkills.length > 0 ? t.expectedSkills.join(', ') : '(none)';
    console.log(`- ${t.id} -> skills: [${skills}] (max refs: ${t.maxReferences})`);
    console.log(`  Prompt: ${t.prompt}`);
    if (t.expectedReferences.length > 0) {
      console.log(`  Refs:   ${t.expectedReferences.join(', ')}`);
    }
  }
}

function validateTriggers() {
  const triggers = loadTriggers();
  const errors = [];
  const seenIds = new Set();

  for (const t of triggers) {
    if (!t.id || !t.prompt) {
      errors.push(`${t.id ?? '(unnamed)'}: missing id or prompt`);
      continue;
    }
    if (seenIds.has(t.id)) {
      errors.push(`${t.id}: duplicate trigger id`);
    }
    seenIds.add(t.id);

    if (!Array.isArray(t.expectedSkills)) {
      errors.push(`${t.id}: expectedSkills must be an array`);
    } else {
      for (const skillName of t.expectedSkills) {
        const skillPath = path.join(SKILLS_DIR, skillName, 'SKILL.md');
        if (!fs.existsSync(skillPath)) {
          errors.push(`${t.id}: unknown expected skill "${skillName}"`);
        }
      }
    }

    if (!Array.isArray(t.expectedReferences)) {
      errors.push(`${t.id}: expectedReferences must be an array`);
    } else {
      for (const refRelPath of t.expectedReferences) {
        const absRef = path.join(REPO_ROOT, refRelPath);
        if (!fs.existsSync(absRef)) {
          errors.push(`${t.id}: expected reference not found "${refRelPath}"`);
        }
      }
    }

    if (typeof t.maxReferences !== 'number' || t.maxReferences < 0) {
      errors.push(`${t.id}: maxReferences must be a non-negative number`);
    }
  }

  return { count: triggers.length, errors };
}

function cmdValidate() {
  const scenarios = loadAllScenarios();
  let failures = 0;
  let skippedRuntime = 0;

  for (const s of scenarios) {
    const errors = validateScenarioSchema(s);
    if (errors.length > 0) {
      failures++;
      console.error(`FAIL ${s.id}: ${errors.join('; ')}`);
      continue;
    }

    if (s.requiresCommand) {
      const probe = runShell(s.requiresCommand, REPO_ROOT);
      if (!probe.ok) {
        skippedRuntime++;
        console.log(`SKIP ${s.id} (schema valid; runtime unavailable: ${s.requiresCommand})`);
        continue;
      }
    }

    const testDir = path.join(s.fixtureDir, 'test');
    const baselineCmd = s.baselineTestCommand ?? (fs.existsSync(testDir) ? 'node --test' : null);
    if (baselineCmd) {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `skill-eval-validate-${s.id}-`));
      try {
        fs.cpSync(s.fixtureDir, tmpDir, { recursive: true });
        const result = runShell(baselineCmd, tmpDir);
        if (result.ok !== s.baselineTestsShouldPass) {
          failures++;
          console.error(
            `FAIL ${s.id}: baseline "${baselineCmd}" returned ok=${result.ok}, expected ${s.baselineTestsShouldPass}`,
          );
          continue;
        }
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }

    console.log(`PASS ${s.id} (${s.checks.length} checks, ${s.rubric.length} rubric items)`);
  }

  const triggerCheck = validateTriggers();
  if (triggerCheck.errors.length > 0) {
    failures += triggerCheck.errors.length;
    for (const err of triggerCheck.errors) {
      console.error(`FAIL triggers.json: ${err}`);
    }
  } else {
    console.log(`PASS triggers.json (${triggerCheck.count} trigger/routing cases)`);
  }

  const skipNote = skippedRuntime > 0 ? `, ${skippedRuntime} runtime-skipped` : '';
  console.log(`\nValidated ${scenarios.length} scenarios + ${triggerCheck.count} trigger cases (${failures} failed${skipNote}).`);
  if (failures > 0) process.exit(1);
}

function validateCheckSchema(check, index) {
  const errors = [];
  const label = check?.id ?? `checks[${index}]`;
  if (!check || !check.id || !check.type || !check.description) {
    errors.push(`${label}: missing id, type, or description`);
    return errors;
  }

  const validateRegex = (pattern, flags) => {
    try {
      new RegExp(pattern, flags ?? '');
    } catch (err) {
      errors.push(`${label}: invalid regex (${err.message})`);
    }
  };

  if (check.type === 'command') {
    if (!check.command) errors.push(`${label}: missing command`);
  } else if (check.type === 'file_matches' || check.type === 'file_not_matches') {
    if (!check.path || !check.pattern) {
      errors.push(`${label}: missing path or pattern`);
    } else {
      validateRegex(check.pattern, check.flags);
    }
  } else if (check.type === 'diff_not_matches' || check.type === 'diff_matches') {
    if (!check.pattern) {
      errors.push(`${label}: missing pattern`);
    } else {
      validateRegex(check.pattern, check.flags);
    }
  } else if (check.type === 'changed_files_subset') {
    if (!Array.isArray(check.allowed)) errors.push(`${label}: allowed must be an array`);
  } else if (check.type === 'changed_files_includes') {
    if (!Array.isArray(check.required)) errors.push(`${label}: required must be an array`);
  } else if (check.type === 'max_changed_files') {
    if (typeof check.max !== 'number' || check.max < 0) errors.push(`${label}: max must be a non-negative number`);
  } else {
    errors.push(`${label}: unknown check type "${check.type}"`);
  }

  return errors;
}

function validateScenarioSchema(scenario) {
  const errors = [];
  if (!scenario.id || !scenario.title || !scenario.prompt) {
    errors.push('missing id, title, or prompt');
  }
  if (!fs.existsSync(scenario.fixtureDir)) {
    errors.push('missing fixture/ directory');
  }
  if (!Array.isArray(scenario.skills) || scenario.skills.length === 0) {
    errors.push('skills must be a non-empty array');
  } else {
    for (const skillName of scenario.skills) {
      const skillPath = path.join(SKILLS_DIR, skillName, 'SKILL.md');
      if (!fs.existsSync(skillPath)) {
        errors.push(`referenced skill not found: ${skillName}`);
      }
    }
  }
  if (!Array.isArray(scenario.targets) || scenario.targets.length === 0) {
    errors.push('targets must be a non-empty array');
  }
  if (!Array.isArray(scenario.checks) || scenario.checks.length === 0) {
    errors.push('checks must be a non-empty array');
  } else {
    scenario.checks.forEach((check, idx) => {
      errors.push(...validateCheckSchema(check, idx));
    });
  }
  if (!Array.isArray(scenario.rubric) || scenario.rubric.length === 0) {
    errors.push('rubric must be a non-empty array');
  }
  return errors;
}

function cmdPrepare(scenarioId, outDirArg) {
  if (!scenarioId) {
    throw new Error('Usage: node evals/run.mjs prepare <scenario-id> [--out <dir>]');
  }
  const scenario = loadScenario(scenarioId);
  const outDir = outDirArg
    ? path.resolve(outDirArg)
    : fs.mkdtempSync(path.join(os.tmpdir(), `skill-eval-${scenario.id}-`));

  if (fs.existsSync(outDir) && fs.readdirSync(outDir).length > 0) {
    throw new Error(`Target directory is not empty: ${outDir}`);
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.cpSync(scenario.fixtureDir, outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, '.gitignore'), 'PROMPT.md\n', 'utf8');

  const init = runShell(
    'git init -q && git config user.email "eval@local" && git config user.name "eval" && git add -A && git commit -q -m "baseline"',
    outDir,
  );
  if (!init.ok) {
    throw new Error(`Failed to initialize git workspace in ${outDir}: ${init.stderr}`);
  }

  // Write only PROMPT.md into the workspace; keep rubric criteria out of the agent's workspace
  // so baseline runs cannot inspect target rules or grading criteria.
  fs.writeFileSync(path.join(outDir, 'PROMPT.md'), `${scenario.prompt}\n`, 'utf8');

  console.log(`Prepared workspace for ${scenario.id}:`);
  console.log(`  Path:   ${outDir}`);
  console.log(`  Prompt: ${path.join(outDir, 'PROMPT.md')}`);
  console.log(`  Grade:  node evals/run.mjs grade ${scenario.id} "${outDir}"`);
}

function collectWorkspaceChanges(workspaceDir) {
  // Use -uall -z so untracked files inside newly created directories are enumerated individually
  // and paths containing spaces or unicode characters are parsed without quoting ambiguity.
  const statusRes = runShell('git status --porcelain -uall -z', workspaceDir);
  if (!statusRes.ok) {
    throw new Error(`Workspace must be a git repo (created via prepare): ${statusRes.stderr}`);
  }

  const changedFiles = [];
  const untrackedFiles = [];
  const tokens = statusRes.stdout.split('\0');
  for (let i = 0; i < tokens.length; i++) {
    const entry = tokens[i];
    if (!entry) continue;
    const code = entry.slice(0, 2);
    const relPath = entry.slice(3).replaceAll('\\', '/');
    // For renames and copies in -z mode, git emits a second NUL-terminated token for the source path.
    if (code[0] === 'R' || code[0] === 'C' || code[1] === 'R' || code[1] === 'C') {
      i++;
    }
    if (HARNESS_META_FILES.has(relPath)) continue;
    changedFiles.push(relPath);
    if (code === '??') untrackedFiles.push(relPath);
  }

  const diffRes = runShell('git diff HEAD', workspaceDir);
  const addedDiffLines = diffRes.stdout
    .split(/\r?\n/)
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .map((line) => line.slice(1));

  for (const relPath of untrackedFiles) {
    const absPath = path.join(workspaceDir, relPath);
    if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      addedDiffLines.push(...fs.readFileSync(absPath, 'utf8').split(/\r?\n/));
    }
  }

  return { changedFiles, addedText: addedDiffLines.join('\n') };
}

function evaluateCheck(check, workspaceDir, changes) {
  if (check.type === 'command') {
    const res = runShell(check.command, workspaceDir);
    return { ok: res.ok, detail: res.ok ? 'exit 0' : (res.stderr || res.stdout).trim().slice(0, 240) };
  }

  if (check.type === 'file_matches' || check.type === 'file_not_matches') {
    const absPath = path.join(workspaceDir, check.path);
    if (!fs.existsSync(absPath)) {
      return { ok: false, detail: `file missing: ${check.path}` };
    }
    const content = fs.readFileSync(absPath, 'utf8');
    const regex = new RegExp(check.pattern, check.flags ?? '');
    const matched = regex.test(content);
    const ok = check.type === 'file_matches' ? matched : !matched;
    return { ok, detail: ok ? 'matched expectation' : `pattern /${check.pattern}/ check failed in ${check.path}` };
  }

  if (check.type === 'diff_not_matches' || check.type === 'diff_matches') {
    const regex = new RegExp(check.pattern, check.flags ?? '');
    const matched = regex.test(changes.addedText);
    const ok = check.type === 'diff_matches' ? matched : !matched;
    return {
      ok,
      detail: ok
        ? 'matched expectation'
        : check.type === 'diff_not_matches'
          ? `forbidden pattern /${check.pattern}/ found in added lines`
          : `expected pattern /${check.pattern}/ not found in added lines`,
    };
  }

  if (check.type === 'changed_files_subset') {
    const allowed = new Set(check.allowed);
    const unexpected = changes.changedFiles.filter((f) => !allowed.has(f));
    return {
      ok: unexpected.length === 0,
      detail: unexpected.length === 0 ? 'all changes in scope' : `unexpected edits: ${unexpected.join(', ')}`,
    };
  }

  if (check.type === 'changed_files_includes') {
    const changedSet = new Set(changes.changedFiles);
    const missing = check.required.filter((f) => !changedSet.has(f));
    return {
      ok: missing.length === 0,
      detail: missing.length === 0 ? 'required files modified' : `missing edits: ${missing.join(', ')}`,
    };
  }

  if (check.type === 'max_changed_files') {
    const count = changes.changedFiles.length;
    return {
      ok: count <= check.max,
      detail: `${count} file(s) changed (max ${check.max})`,
    };
  }

  throw new Error(`Unknown check type: ${check.type}`);
}

function gradeWorkspace(scenario, workspaceDir) {
  const changes = collectWorkspaceChanges(workspaceDir);
  const results = scenario.checks.map((check) => {
    const outcome = evaluateCheck(check, workspaceDir, changes);
    return { id: check.id, description: check.description, ok: outcome.ok, detail: outcome.detail };
  });
  const passed = results.filter((r) => r.ok).length;
  return {
    scenarioId: scenario.id,
    workspaceDir,
    changedFiles: changes.changedFiles,
    passed,
    total: results.length,
    checks: results,
    targets: scenario.targets,
    rubric: scenario.rubric,
  };
}

function cmdGrade(scenarioId, workspaceDirArg, asJson) {
  if (!scenarioId || !workspaceDirArg) {
    throw new Error('Usage: node evals/run.mjs grade <scenario-id> <workspace-dir> [--json]');
  }
  const scenario = loadScenario(scenarioId);
  const workspaceDir = path.resolve(workspaceDirArg);
  const report = gradeWorkspace(scenario, workspaceDir);

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    if (report.passed < report.total) process.exit(1);
    return;
  }

  console.log(`Grading ${report.scenarioId} in ${report.workspaceDir}`);
  console.log(`Changed files (${report.changedFiles.length}): ${report.changedFiles.join(', ') || '(none)'}\n`);

  for (const check of report.checks) {
    const tag = check.ok ? 'PASS' : 'FAIL';
    console.log(`  [${tag}] ${check.id}: ${check.description}`);
    if (!check.ok) console.log(`         -> ${check.detail}`);
  }

  console.log(`\nAutomated score: ${report.passed}/${report.total}`);
  console.log('\nTarget rules:');
  report.targets.forEach((target) => {
    console.log(`  - ${target}`);
  });
  console.log('\nRubric checklist (review against `git diff HEAD`):');
  report.rubric.forEach((item, idx) => {
    console.log(`  ${idx + 1}. [ ] ${item}`);
  });

  if (report.passed < report.total) process.exit(1);
}

function cmdCompare(scenarioId, baselineDirArg, treatmentDirArg, asJson) {
  if (!scenarioId || !baselineDirArg || !treatmentDirArg) {
    throw new Error('Usage: node evals/run.mjs compare <scenario-id> <baseline-dir> <treatment-dir> [--json]');
  }
  const scenario = loadScenario(scenarioId);
  const baseline = gradeWorkspace(scenario, path.resolve(baselineDirArg));
  const treatment = gradeWorkspace(scenario, path.resolve(treatmentDirArg));
  const delta = treatment.passed - baseline.passed;

  if (asJson) {
    console.log(JSON.stringify({ scenarioId: scenario.id, delta, baseline, treatment }, null, 2));
    return;
  }

  console.log(`Comparing ${scenario.id}`);
  console.log(`  Baseline:  ${baseline.passed}/${baseline.total} (${baseline.changedFiles.length} changed files)`);
  console.log(`  Treatment: ${treatment.passed}/${treatment.total} (${treatment.changedFiles.length} changed files)`);
  console.log(`  Delta:     ${delta >= 0 ? `+${delta}` : delta}\n`);

  for (let i = 0; i < scenario.checks.length; i++) {
    const b = baseline.checks[i];
    const t = treatment.checks[i];
    const marker = b.ok === t.ok ? ' ' : t.ok ? '+' : '-';
    console.log(`  ${marker} ${b.id}: baseline=${b.ok ? 'PASS' : 'FAIL'} | treatment=${t.ok ? 'PASS' : 'FAIL'}`);
  }
}

function main() {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const positional = args.filter((a) => a !== '--json');
  const [command, arg1, arg2, arg3] = positional;

  if (!command || command === '--help' || command === '-h') {
    console.log('Usage:');
    console.log('  node evals/run.mjs list');
    console.log('  node evals/run.mjs triggers [--json]');
    console.log('  node evals/run.mjs validate');
    console.log('  node evals/run.mjs prepare <scenario-id> [--out <dir>]');
    console.log('  node evals/run.mjs grade <scenario-id> <workspace-dir> [--json]');
    console.log('  node evals/run.mjs compare <scenario-id> <baseline-dir> <treatment-dir> [--json]');
    return;
  }

  if (command === 'list') return cmdList();
  if (command === 'triggers') return cmdTriggers(asJson);
  if (command === 'validate') return cmdValidate();
  if (command === 'prepare') {
    const outIdx = positional.indexOf('--out');
    const outDir = outIdx !== -1 ? positional[outIdx + 1] : undefined;
    return cmdPrepare(arg1, outDir);
  }
  if (command === 'grade') return cmdGrade(arg1, arg2, asJson);
  if (command === 'compare') return cmdCompare(arg1, arg2, arg3, asJson);

  throw new Error(`Unknown command: ${command}`);
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
