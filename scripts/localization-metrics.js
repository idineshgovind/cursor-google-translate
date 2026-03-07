#!/usr/bin/env node
/**
 * Localization metrics: total strings, languages, coverage, per-language stats.
 * Usage: node scripts/localization-metrics.js [rootDir]
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());

function runScript(name, args) {
  const r = spawnSync(process.execPath, [path.join(__dirname, name), ...args], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024
  });
  return r.stdout ? r.stdout.trim() : '';
}

function run() {
  const out = runScript('translation-coverage.js', [rootDir]);
  let data = {};
  try {
    data = JSON.parse(out || '{}');
  } catch (e) {}
  const totalStrings = data.baseKeys || 0;
  const languages = data.languages || [];
  const totalTranslated = languages.reduce((sum, l) => sum + (l.translated || 0), 0);
  const avgCoverage = languages.length
    ? Math.round(languages.reduce((sum, l) => sum + parseInt(String(l.coverage).replace('%', ''), 10), 0) / languages.length)
    : 0;
  const metrics = {
    totalStrings,
    languages: languages.length,
    totalTranslationEntries: totalTranslated,
    averageCoveragePercent: avgCoverage,
    perLanguage: languages.map((l) => ({
      language: l.language,
      name: l.languageName,
      translated: l.translated,
      missing: l.missing,
      coverage: l.coverage
    })),
    summaryText: data.summaryText || `Total strings: ${totalStrings}\nLanguages: ${languages.length}\nCoverage: ${avgCoverage}%`
  };
  process.stdout.write(JSON.stringify(metrics, null, 2));
}

run();
