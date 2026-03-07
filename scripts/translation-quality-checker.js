#!/usr/bin/env node
/**
 * Detect suspicious translations: identical to source, extremely short/long.
 * Add warnings to localization report. Can be used standalone or by coverage/report scripts.
 * Usage: node scripts/translation-quality-checker.js [rootDir]
 * Output: JSON with warnings array.
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());
const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));

function runScript(name, args) {
  const r = spawnSync(process.execPath, [path.join(__dirname, name), ...args], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024
  });
  return r.stdout ? r.stdout.trim() : '';
}

function getBase() {
  try {
    return JSON.parse(runScript('project-language-detector.js', [rootDir]) || '{}');
  } catch (e) {
    return { baseLanguage: 'en', baseFile: '' };
  }
}

function getFiles() {
  try {
    return JSON.parse(runScript('localization-scanner.js', [rootDir]) || '[]');
  } catch (e) {
    return [];
  }
}

function parseFile(relPath) {
  const full = path.join(rootDir, relPath);
  if (!fs.existsSync(full)) return null;
  const lower = relPath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) return xmlParser.parseXmlFile(full);
  if (lower.endsWith('.json')) return jsonParser.parseJsonFile(full);
  if (lower.endsWith('.strings')) return iosParser.parseStringsFile(full);
  return null;
}

const MIN_LENGTH = 1;
const MAX_LENGTH = 2000;

function run() {
  const report = { warnings: [], summary: {} };
  const { baseFile, baseLanguage } = getBase();
  const files = getFiles();
  const baseParsed = baseFile ? parseFile(baseFile) : null;
  const baseKeys = baseParsed && baseParsed.keys ? baseParsed.keys : {};

  for (const rel of files) {
    const parsed = parseFile(rel);
    if (!parsed || !parsed.keys) continue;
    const lang = rel.match(/values-([a-z-]+)/)?.[1] || rel.match(/([a-z-]+)\.(json|strings)/)?.[1] || '';

    for (const [key, value] of Object.entries(parsed.keys)) {
      const baseValue = baseKeys[key];
      const str = String(value || '');
      const baseStr = baseValue != null ? String(baseValue) : '';

      if (baseStr && str.trim().toLowerCase() === baseStr.trim().toLowerCase()) {
        report.warnings.push({ file: rel, key, language: lang, type: 'identical_to_source', value: str.slice(0, 60) });
      }
      if (str.length > 0 && str.length < MIN_LENGTH) {
        report.warnings.push({ file: rel, key, language: lang, type: 'extremely_short', length: str.length });
      }
      if (str.length > MAX_LENGTH) {
        report.warnings.push({ file: rel, key, language: lang, type: 'extremely_long', length: str.length, max: MAX_LENGTH });
      }
    }
  }

  report.summary = { totalWarnings: report.warnings.length };
  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
