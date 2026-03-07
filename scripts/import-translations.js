#!/usr/bin/env node
/**
 * Import translations from CSV or JSON into project localization files.
 * CSV format: key,en,ta,fr...
 * Usage: node scripts/import-translations.js [rootDir] <inputPath> [format]
 * format: csv | json (default: csv)
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());
const inputPath = process.argv[3]; // path to CSV or JSON file
const format = (process.argv[4] || (inputPath && inputPath.endsWith('.json') ? 'json' : 'csv')).toLowerCase();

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

function parseCsv(content) {
  const lines = content.split(/\n/).filter(Boolean);
  if (lines.length < 2) return { keys: [], baseLanguage: '', languages: [], rows: {} };
  const header = lines[0].replace(/^"|"$/g, '').split(/","?/).map((c) => c.replace(/^"|"$/g, ''));
  const keys = [];
  const rows = {};
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].replace(/^"|"$/g, '').split(/","?/).map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"'));
    const key = cells[0];
    keys.push(key);
    rows[key] = {};
    for (let j = 1; j < header.length && j < cells.length; j++) {
      rows[key][header[j]] = cells[j] || '';
    }
  }
  return { keys, baseLanguage: header[1] || 'en', languages: header.slice(1), rows };
}

function parseJsonImport(content) {
  const data = JSON.parse(content);
  const keys = data.keys || Object.keys(data.translations?.[data.baseLanguage] || {});
  const rows = {};
  for (const key of keys) {
    rows[key] = {};
    for (const [lang, map] of Object.entries(data.translations || {})) {
      rows[key][lang] = map[key] != null ? String(map[key]) : '';
    }
  }
  return { keys, baseLanguage: data.baseLanguage || 'en', languages: Object.keys(data.translations || {}).filter((l) => l !== data.baseLanguage), rows };
}

function getTargetPath(baseFile, baseLang, targetLang) {
  const b = baseFile.replace(/\\/g, '/');
  if (b.includes('/values/') || b.includes('/values-' + baseLang + '/')) {
    return b.replace(/\/values(-[^/]+)?\//, '/values-' + targetLang + '/');
  }
  if (b.includes('.lproj')) return b.replace(new RegExp('\\/' + baseLang + '\\.lproj\\/'), '/' + targetLang + '.lproj/');
  return b.replace(new RegExp('\\/' + baseLang + '\\.(json|po|properties)$', 'i'), '/' + targetLang + '.$1');
}

function run() {
  if (!inputPath) {
    process.stderr.write('Usage: node import-translations.js [rootDir] <inputPath> [format]\n');
    process.exit(1);
  }
  const fullPath = path.isAbsolute(inputPath) ? inputPath : path.join(rootDir, inputPath);
  if (!fs.existsSync(fullPath)) {
    process.stderr.write('Input file not found: ' + fullPath + '\n');
    process.exit(1);
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  const data = format === 'json' ? parseJsonImport(content) : parseCsv(content);
  const { baseFile, baseLanguage } = getBase();
  if (!baseFile) {
    process.stderr.write('Could not detect base file.\n');
    process.exit(1);
  }
  const lower = baseFile.toLowerCase().replace(/\\/g, '/');
  for (const lang of data.languages) {
    if (lang === data.baseLanguage) continue;
    const targetPath = path.join(rootDir, getTargetPath(baseFile, baseLanguage, lang));
    const keys = {};
    for (const key of data.keys) {
      const val = data.rows[key]?.[lang];
      if (val != null) keys[key] = val;
    }
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    if (lower.endsWith('strings.xml')) fs.writeFileSync(targetPath, xmlParser.buildXml(keys, {}, {}), 'utf8');
    else if (lower.endsWith('.json')) fs.writeFileSync(targetPath, jsonParser.buildJson(keys), 'utf8');
    else if (lower.endsWith('.strings')) fs.writeFileSync(targetPath, iosParser.buildStrings(keys, {}), 'utf8');
  }
  process.stdout.write(JSON.stringify({ imported: data.languages, keys: data.keys.length }));
}

run();
