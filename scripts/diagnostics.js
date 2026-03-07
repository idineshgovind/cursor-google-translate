#!/usr/bin/env node
/**
 * Plugin diagnostics: config validity, translation memory health,
 * localization file structure, missing dependencies.
 * Usage: node scripts/diagnostics.js [rootDir]
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());

const configLoader = require(path.join(__dirname, 'config-loader.js'));
const memory = require(path.join(__dirname, 'translation-memory.js'));
const translateWithContext = require(path.join(__dirname, 'translate-with-context.js'));

function runScript(name, args) {
  const r = spawnSync(process.execPath, [path.join(__dirname, name), ...args], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024
  });
  return r.stdout ? r.stdout.trim() : '';
}

function run() {
  const summary = { ok: true, checks: [] };

  try {
    const config = configLoader.loadConfig(rootDir);
    summary.checks.push({ name: 'config', status: 'ok', message: 'Config loaded', sourceLanguage: config.sourceLanguage, targetLanguages: config.targetLanguages });
  } catch (e) {
    summary.checks.push({ name: 'config', status: 'error', message: e.message });
    summary.ok = false;
  }

  try {
    const mem = memory.load();
    const keys = Object.keys(mem);
    const totalEntries = keys.reduce((acc, k) => acc + (mem[k] && typeof mem[k] === 'object' ? Object.keys(mem[k]).length : 0), 0);
    summary.checks.push({ name: 'translation_memory', status: 'ok', message: 'Memory loadable', entries: totalEntries, sourceKeys: keys.length });
  } catch (e) {
    summary.checks.push({ name: 'translation_memory', status: 'warn', message: e.message || 'Memory not found or invalid' });
  }

  try {
    const files = JSON.parse(runScript('localization-scanner.js', [rootDir]) || '[]');
    const base = JSON.parse(runScript('project-language-detector.js', [rootDir]) || '{}');
    summary.checks.push({ name: 'localization_structure', status: files.length ? 'ok' : 'warn', message: files.length ? `${files.length} locale file(s) found` : 'No locale files found', baseFile: base.baseFile || null });
  } catch (e) {
    summary.checks.push({ name: 'localization_structure', status: 'error', message: e.message });
    summary.ok = false;
  }

  const configPath = path.join(rootDir, '.cursor-google-translate.json');
  summary.checks.push({
    name: 'config_file',
    status: fs.existsSync(configPath) ? 'ok' : 'warn',
    message: fs.existsSync(configPath) ? 'Config file present' : 'No .cursor-google-translate.json in project'
  });

  if (fs.existsSync(path.join(pluginRoot, 'lib', 'translate-api', 'index.js'))) {
    summary.checks.push({ name: 'translate_api', status: 'ok', message: 'Vendored translate API present' });
  } else {
    summary.checks.push({ name: 'translate_api', status: 'error', message: 'Missing lib/translate-api' });
    summary.ok = false;
  }

  process.stdout.write(JSON.stringify(summary, null, 2));
}

run();
