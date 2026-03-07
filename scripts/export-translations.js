#!/usr/bin/env node
/**
 * Export localization data to CSV, JSON, or PO format.
 * Usage: node scripts/export-translations.js [rootDir] [format] [outputPath]
 * format: csv | json | po (default: csv)
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());
const format = (process.argv[3] || 'csv').toLowerCase();
const outputPath = process.argv[4];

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
  const out = runScript('project-language-detector.js', [rootDir]);
  try {
    return JSON.parse(out || '{}');
  } catch (e) {
    return { baseLanguage: 'en', baseFile: '' };
  }
}

function getFiles() {
  const out = runScript('localization-scanner.js', [rootDir]);
  try {
    return JSON.parse(out || '[]');
  } catch (e) {
    return [];
  }
}

function parseFile(filePath) {
  const full = path.join(rootDir, filePath);
  if (!fs.existsSync(full)) return {};
  const lower = filePath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) {
    const p = xmlParser.parseXmlFile(full);
    return { ...p.keys };
  }
  if (lower.endsWith('.json')) {
    const { keys } = jsonParser.parseJsonFile(full);
    return keys;
  }
  if (lower.endsWith('.strings')) {
    const { keys } = iosParser.parseStringsFile(full);
    return keys;
  }
  return {};
}

function inferLang(filePath) {
  const n = filePath.replace(/\\/g, '/');
  const m = n.match(/values-([a-z-]+)\/|([a-z-]+)\.(json|strings|po)/i);
  return m ? (m[1] || m[2]).toLowerCase() : null;
}

function exportCsv(data) {
  const keys = data.keys;
  const langs = data.languages;
  const rows = [['key', data.baseLanguage, ...langs]];
  for (const key of keys) {
    const row = [key];
    row.push(data.base[key] || '');
    for (const lang of langs) {
      row.push((data.byLang[lang] || {})[key] || '');
    }
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}

function exportJson(data) {
  const out = { keys: data.keys, baseLanguage: data.baseLanguage, translations: {} };
  out.translations[data.baseLanguage] = data.base;
  for (const lang of data.languages) {
    out.translations[lang] = data.byLang[lang] || {};
  }
  return JSON.stringify(out, null, 2);
}

function exportPo(data, baseLang) {
  const lines = [];
  for (const key of data.keys) {
    const baseVal = data.base[key] || '';
    lines.push(`# key: ${key}`);
    lines.push(`msgid "${baseVal.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
    lines.push(`msgstr ""`);
    lines.push('');
  }
  return lines.join('\n');
}

function run() {
  const { baseFile, baseLanguage } = getBase();
  const files = getFiles();
  const baseKeys = baseFile ? Object.keys(parseFile(baseFile)) : [];
  const byLang = {};
  const languages = [];
  for (const f of files) {
    const lang = inferLang(f);
    if (!lang || f === baseFile) continue;
    byLang[lang] = parseFile(f);
    if (!languages.includes(lang)) languages.push(lang);
  }
  const base = baseFile ? parseFile(baseFile) : {};
  const data = { keys: baseKeys, baseLanguage, base, languages, byLang };
  let out;
  if (format === 'json') out = exportJson(data);
  else if (format === 'po') out = exportPo(data, baseLanguage);
  else out = exportCsv(data);
  if (outputPath) {
    fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
    fs.writeFileSync(path.resolve(outputPath), out, 'utf8');
  } else {
    process.stdout.write(out);
  }
}

run();
