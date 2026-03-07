#!/usr/bin/env node
/**
 * Translation confidence heuristics: similarity to source, length comparison, placeholder integrity.
 * Output: key -> translation with confidence score. Add to reports.
 * Usage: node scripts/confidence-analyzer.js [rootDir] [targetLang]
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

function countPlaceholders(s) {
  if (typeof s !== 'string') return 0;
  return (s.match(/%[sdioxXf]|%\d+\$[sdioxXf]|\{[^}]+\}|\$\{[^}]+\}/g) || []).length;
}

function similarity(a, b) {
  if (!a || !b) return 0;
  a = String(a).trim().toLowerCase();
  b = String(b).trim().toLowerCase();
  if (a === b) return 1;
  const longer = a.length >= b.length ? a : b;
  const shorter = a.length >= b.length ? b : a;
  const edits = levenshtein(longer, shorter);
  return 1 - edits / longer.length;
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const d = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let j = 1; j <= n; j++) {
    for (let i = 1; i <= m; i++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[m][n];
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
  if (!targetFile) {
    process.stdout.write(JSON.stringify({ error: 'No file for language ' + targetLang, scores: [] }));
    return;
  }
  const targetParsed = parseFile(targetFile);
  const targetKeys = targetParsed.keys || {};
  const scores = [];
  for (const [key, source] of Object.entries(baseKeys)) {
    const trans = targetKeys[key];
    if (trans == null) continue;
    const sim = similarity(source, trans);
    const lenRatio = source.length > 0 ? Math.min(trans.length / source.length, 2) / 2 : 1;
    const phSrc = countPlaceholders(source);
    const phTrans = countPlaceholders(trans);
    const placeholderOk = phSrc === phTrans ? 1 : 0;
    const confidence = Math.round((sim * 0.5 + (1 - Math.abs(1 - lenRatio)) * 0.2 + placeholderOk * 0.3) * 100) / 100;
    scores.push({ key, source, translation: trans, confidence });
  }
  process.stdout.write(JSON.stringify({ language: targetLang, scores }, null, 2));
}

run();
