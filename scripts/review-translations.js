#!/usr/bin/env node
/**
 * AI-assisted review: flag inconsistent terminology, possible grammar issues, untranslated segments.
 * Heuristic-based analysis; generates review report.
 * Usage: node scripts/review-translations.js [rootDir] [targetLang]
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());
const targetLang = process.argv[3] || 'ta';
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

function parseFile(relPath) {
  const full = path.join(rootDir, relPath);
  if (!fs.existsSync(full)) return { keys: {} };
  const lower = relPath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) return xmlParser.parseXmlFile(full);
  if (lower.endsWith('.json')) return jsonParser.parseJsonFile(full);
  if (lower.endsWith('.strings')) return iosParser.parseStringsFile(full);
  return { keys: {} };
}

function inferLangFromPath(filePath) {
  const n = filePath.replace(/\\/g, '/');
  const m = n.match(/values-([a-z-]+)\//);
  if (m) return m[1].toLowerCase();
  const m2 = n.match(/([a-z-]+)\.(json|strings)/);
  if (m2) return m2[1].toLowerCase();
  return null;
}

function run() {
  const files = JSON.parse(runScript('localization-scanner.js', [rootDir]) || '[]');
  const { baseFile, baseLanguage } = getBase();
  const baseParsed = parseFile(baseFile);
  const baseKeys = baseParsed.keys || {};
  const targetFile = files.find((f) => inferLangFromPath(f) === targetLang);
  const report = { language: targetLang, issues: [], summary: {} };
  if (!targetFile) {
    report.issues.push({ type: 'no_file', message: 'No locale file for ' + targetLang });
    process.stdout.write(JSON.stringify(report, null, 2));
    return;
  }
  const targetParsed = parseFile(targetFile);
  const targetKeys = targetParsed.keys || {};
  const normalized = (s) => String(s).trim().toLowerCase();
  for (const [key, source] of Object.entries(baseKeys)) {
    const trans = targetKeys[key];
    if (trans == null) {
      report.issues.push({ type: 'missing', key, source });
      continue;
    }
    if (normalized(trans) === normalized(source)) {
      report.issues.push({ type: 'untranslated', key, value: trans });
    }
    if (trans.length > source.length * 3) {
      report.issues.push({ type: 'very_long', key, sourceLength: source.length, transLength: trans.length });
    }
  }
  const terminology = {};
  for (const [key, trans] of Object.entries(targetKeys)) {
    const words = trans.split(/\s+/).filter(Boolean);
    for (const w of words) {
      terminology[w] = (terminology[w] || []).concat(key);
    }
  }
  const duplicatePhrases = Object.entries(terminology).filter(([, keys]) => keys.length > 3);
  if (duplicatePhrases.length) {
    report.issues.push({ type: 'possible_terminology', message: 'Repeated phrases across keys', sample: duplicatePhrases.slice(0, 5) });
  }
  report.summary = { total: report.issues.length, byType: {} };
  report.issues.forEach((i) => {
    report.summary.byType[i.type] = (report.summary.byType[i.type] || 0) + 1;
  });
  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
