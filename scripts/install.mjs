#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const SKILLS_DIR = path.join(REPO_ROOT, 'skills');

const GLOBAL_TARGETS = {
  agents: path.join(os.homedir(), '.agents', 'skills'),
  claude: path.join(os.homedir(), '.claude', 'skills'),
  gemini: path.join(os.homedir(), '.gemini', 'config', 'skills'),
};

function printHelp() {
  console.log(`Usage: node scripts/install.mjs [options]

Install or link skills from this repository globally or into another project.
Uses Windows Directory Junctions (no admin required) or POSIX symlinks by default.

Options:
  --project <dir>     Install into <dir>/.agents/skills and <dir>/.claude/skills
  --target <name>     Target agent(s): agents, claude, gemini (repeatable)
  --skill <name>      Install only the named skill (repeatable; defaults to all)
  --copy              Copy files instead of linking (recommended when committing into a repo)
  --force             Replace existing directories or links at the destination
  --dry-run           Show planned operations without modifying the filesystem
  -h, --help          Show this help message
`);
}

function parseArgs(argv) {
  const options = {
    projectDir: null,
    targets: [],
    skills: [],
    copy: false,
    force: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--copy') {
      options.copy = true;
    } else if (arg === '--force') {
      options.force = true;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--project') {
      const value = argv[++i];
      if (!value) throw new Error('--project requires a directory path');
      options.projectDir = path.resolve(value);
    } else if (arg === '--target') {
      const value = argv[++i];
      if (!value) throw new Error('--target requires a target name (agents, claude, gemini)');
      options.targets.push(value.toLowerCase());
    } else if (arg === '--skill') {
      const value = argv[++i];
      if (!value) throw new Error('--skill requires a skill directory name');
      options.skills.push(value);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function discoverSkills(requestedSkills) {
  const available = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(SKILLS_DIR, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .sort();

  if (requestedSkills.length === 0) return available;

  const availableSet = new Set(available);
  for (const name of requestedSkills) {
    if (!availableSet.has(name)) {
      throw new Error(`Unknown skill "${name}". Available: ${available.join(', ')}`);
    }
  }
  return [...new Set(requestedSkills)];
}

function resolveTargetDirs(options) {
  if (options.projectDir) {
    const projectTargets = {
      agents: path.join(options.projectDir, '.agents', 'skills'),
      claude: path.join(options.projectDir, '.claude', 'skills'),
    };
    const selected = options.targets.length > 0 ? options.targets : ['agents', 'claude'];
    return selected.map((name) => {
      if (!projectTargets[name]) {
        throw new Error(`Unsupported --project target "${name}". Use: agents, claude`);
      }
      return { name, dir: projectTargets[name] };
    });
  }

  const selected = options.targets.length > 0 ? options.targets : Object.keys(GLOBAL_TARGETS);
  return selected.map((name) => {
    if (!GLOBAL_TARGETS[name]) {
      throw new Error(`Unsupported target "${name}". Use: ${Object.keys(GLOBAL_TARGETS).join(', ')}`);
    }
    return { name, dir: GLOBAL_TARGETS[name] };
  });
}

function isSameLinkTarget(destPath, expectedSource) {
  try {
    const stat = fs.lstatSync(destPath);
    if (!stat.isSymbolicLink()) return false;
    return path.resolve(fs.realpathSync(destPath)) === path.resolve(expectedSource);
  } catch {
    return false;
  }
}

function removeExisting(destPath) {
  const stat = fs.lstatSync(destPath);
  if (stat.isSymbolicLink()) {
    fs.unlinkSync(destPath);
    return;
  }
  fs.rmSync(destPath, { recursive: true, force: true });
}

function installSkill({ skillName, sourceDir, targetDir, copy, force, dryRun }) {
  const destPath = path.join(targetDir, skillName);
  const exists = fs.existsSync(destPath) || (() => {
    try {
      fs.lstatSync(destPath);
      return true;
    } catch {
      return false;
    }
  })();

  if (!copy && exists && isSameLinkTarget(destPath, sourceDir)) {
    return { status: 'up-to-date', destPath };
  }

  if (exists && !force) {
    return { status: 'skipped (exists; pass --force to replace)', destPath };
  }

  const mode = copy ? 'copy' : process.platform === 'win32' ? 'junction' : 'symlink';
  const pastTense = { copy: 'copied', junction: 'linked (junction)', symlink: 'linked (symlink)' };
  if (dryRun) {
    return { status: `would ${mode}`, destPath };
  }

  fs.mkdirSync(targetDir, { recursive: true });
  if (exists) removeExisting(destPath);

  if (copy) {
    fs.cpSync(sourceDir, destPath, { recursive: true });
  } else {
    fs.symlinkSync(sourceDir, destPath, process.platform === 'win32' ? 'junction' : 'dir');
  }
  return { status: pastTense[mode], destPath };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const skills = discoverSkills(options.skills);
  const targets = resolveTargetDirs(options);
  let skipped = 0;

  for (const target of targets) {
    for (const skillName of skills) {
      const sourceDir = path.join(SKILLS_DIR, skillName);
      const outcome = installSkill({
        skillName,
        sourceDir,
        targetDir: target.dir,
        copy: options.copy,
        force: options.force,
        dryRun: options.dryRun,
      });
      if (outcome.status.startsWith('skipped')) skipped++;
      console.log(`[${outcome.status}] ${skillName} -> ${outcome.destPath}`);
    }
  }

  if (skipped > 0) {
    console.log(`\n${skipped} destination(s) skipped because they already exist. Re-run with --force to replace.`);
  }
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
