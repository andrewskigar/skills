#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EVALS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(EVALS_DIR, '..');
const SCENARIOS_DIR = path.join(EVALS_DIR, 'scenarios');
const SKILLS_DIR = path.join(REPO_ROOT, 'skills');
const HARNESS_META_FILES = new Set(['PROMPT.md', 'RUBRIC.md', '.gitignore']);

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

function cmdValidate() {
  const scenarios = loadAllScenarios();
  let failures = 0;

  for (const s of scenarios) {
    const errors = validateScenarioSchema(s);
    if (errors.length > 0) {
      failures++;
      console.error(`FAIL ${s.id}: ${errors.join('; ')}`);
      continue;
    }

    const testDir = path.join(s.fixtureDir, 'test');
    if (fs.existsSync(testDir)) {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `skill-eval-validate-${s.id}-`));
      try {
        fs.cpSync(s.fixtureDir, tmpDir, { recursive: true });
        const result = runShell('node --test', tmpDir);
        if (result.ok !== s.baselineTestsShouldPass) {
          failures++;
          console.error(
            `FAIL ${s.id}: baseline node --test returned ok=${result.ok}, expected ${s.baselineTestsShouldPass}`,
          );
          continue;
        }
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }

    console.log(`PASS ${s.id} (${s.checks.length} checks, ${s.rubric.length} rubric items)`);
  }

  console.log(`\nValidated ${scenarios.length} scenarios (${failures} failed).`);
  if (failures > 0) process.exit(1);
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
  if (!Array.isArray(scenario.checks) || scenario.checks.length === 0) {
    errors.push('checks must be a non-empty array');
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
  fs.writeFileSync(path.join(outDir, '.gitignore'), 'PROMPT.md\nRUBRIC.md\n', 'utf8');

  const init = runShell(
    'git init -q && git config user.email "eval@local" && git config user.name "eval" && git add -A && git commit -q -m "baseline"',
    outDir,
  );
  if (!init.ok) {
    throw new Error(`Failed to initialize git workspace in ${outDir}: ${init.stderr}`);
  }

  fs.writeFileSync(path.join(outDir, 'PROMPT.md'), `${scenario.prompt}\n`, 'utf8');
  const rubricLines = [
    `# Rubric — ${scenario.id}`,
    '',
    `Skills: ${scenario.skills.join(', ')}`,
    '',
    '## Targets',
    ...scenario.targets.map((t) => `- ${t}`),
    '',
    '## Criteria (Yes / No)',
    ...scenario.rubric.map((r, i) => `${i + 1}. [ ] ${r}`),
    '',
  ];
  fs.writeFileSync(path.join(outDir, 'RUBRIC.md'), rubricLines.join('\n'), 'utf8');

  console.log(`Prepared workspace for ${scenario.id}:`);
  console.log(`  Path:   ${outDir}`);
  console.log(`  Prompt: ${path.join(outDir, 'PROMPT.md')}`);
  console.log(`  Grade:  node evals/run.mjs grade ${scenario.id} "${outDir}"`);
}

function collectWorkspaceChanges(workspaceDir) {
  const statusRes = runShell('git status --porcelain', workspaceDir);
  if (!statusRes.ok) {
    throw new Error(`Workspace must be a git repo (created via prepare): ${statusRes.stderr}`);
  }

  const changedFiles = [];
  const untrackedFiles = [];
  for (const rawLine of statusRes.stdout.split(/\r?\n/)) {
    if (!rawLine.trim()) continue;
    const code = rawLine.slice(0, 2);
    const relPath = rawLine.slice(3).trim().replaceAll('\\', '/');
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

  if (check.type === 'diff_not_matches') {
    const regex = new RegExp(check.pattern, check.flags ?? '');
    const matched = regex.test(changes.addedText);
    return { ok: !matched, detail: !matched ? 'clean' : `forbidden pattern /${check.pattern}/ found in added lines` };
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

function cmdGrade(scenarioId, workspaceDirArg) {
  if (!scenarioId || !workspaceDirArg) {
    throw new Error('Usage: node evals/run.mjs grade <scenario-id> <workspace-dir>');
  }
  const scenario = loadScenario(scenarioId);
  const workspaceDir = path.resolve(workspaceDirArg);
  const changes = collectWorkspaceChanges(workspaceDir);

  console.log(`Grading ${scenario.id} in ${workspaceDir}`);
  console.log(`Changed files (${changes.changedFiles.length}): ${changes.changedFiles.join(', ') || '(none)'}\n`);

  let passed = 0;
  for (const check of scenario.checks) {
    const result = evaluateCheck(check, workspaceDir, changes);
    if (result.ok) passed++;
    const tag = result.ok ? 'PASS' : 'FAIL';
    console.log(`  [${tag}] ${check.id}: ${check.description}`);
    if (!result.ok) console.log(`         -> ${result.detail}`);
  }

  console.log(`\nAutomated score: ${passed}/${scenario.checks.length}`);
  console.log('\nRubric checklist (review against `git diff HEAD`):');
  scenario.rubric.forEach((item, idx) => {
    console.log(`  ${idx + 1}. [ ] ${item}`);
  });

  if (passed < scenario.checks.length) process.exit(1);
}

function main() {
  const [command, arg1, arg2, arg3] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    console.log('Usage:');
    console.log('  node evals/run.mjs list');
    console.log('  node evals/run.mjs validate');
    console.log('  node evals/run.mjs prepare <scenario-id> [--out <dir>]');
    console.log('  node evals/run.mjs grade <scenario-id> <workspace-dir>');
    return;
  }

  if (command === 'list') return cmdList();
  if (command === 'validate') return cmdValidate();
  if (command === 'prepare') {
    const outDir = arg2 === '--out' ? arg3 : undefined;
    return cmdPrepare(arg1, outDir);
  }
  if (command === 'grade') return cmdGrade(arg1, arg2);

  throw new Error(`Unknown command: ${command}`);
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
