#!/usr/bin/env node
/**
 * Full automatic localization pipeline: scan, extract strings, update base, detect missing, translate, validate, report.
 * Usage: node scripts/auto-localize.js [rootDir] [--ci] [ta] [fr] ...
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : process.cwd());
const ciMode = process.argv.includes('--ci');
const langs = process.argv.slice(2).filter((a) => a && !a.startsWith('--') && /^[a-z-]{2,6}$/i.test(a));

function runScript(name, args) {
  const r = spawnSync(process.execPath, [path.join(__dirname, name), ...args], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024
  });
  return r.stdout ? r.stdout.trim() : '';
}

function run() {
  const report = { steps: [], errors: [], summary: {} };
  report.steps.push('1. Scan repository');
  const files = JSON.parse(runScript('localization-scanner.js', [rootDir]) || '[]');
  report.steps.push('2. Detect base language');
  const base = JSON.parse(runScript('project-language-detector.js', [rootDir]) || '{}');
  report.steps.push('3. Extract hardcoded strings (optional)');
  try {
    const extracted = runScript('string-extractor.js', [rootDir]);
    const data = JSON.parse(extracted);
    if (data.extracted > 0) report.summary.extractedStrings = data.extracted;
  } catch (e) {}
  report.steps.push('4. Detect missing translations & translate');
  let targetLangs = langs;
  if (!targetLangs.length) {
    try {
      const cfg = JSON.parse(fs.readFileSync(path.join(rootDir, '.cursor-google-translate.json'), 'utf8'));
      targetLangs = cfg.targetLanguages || [];
    } catch (e) {}
  }
  if (base.baseFile && targetLangs.length) {
    const localizeArgs = [rootDir, ciMode ? '--ci' : null, ...targetLangs].filter(Boolean);
    runScript('localize-missing.js', localizeArgs);
  }
  report.steps.push('5. Lint localization');
  const lintOut = runScript('localization-linter.js', [rootDir]);
  try {
    const lint = JSON.parse(lintOut);
    report.summary.lintErrors = lint.summary?.totalErrors ?? 0;
    report.summary.lintWarnings = lint.summary?.totalWarnings ?? 0;
  } catch (e) {}
  report.steps.push('6. Generate report');
  const coverageOut = runScript('translation-coverage.js', [rootDir]);
  try {
    const cov = JSON.parse(coverageOut);
    report.summary.baseKeys = cov.baseKeys;
    report.summary.languages = cov.languages?.length ?? 0;
    report.summary.summaryText = cov.summaryText;
  } catch (e) {}
  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
