#!/usr/bin/env node
/**
 * Lint localization files: missing placeholders, broken HTML, missing translations, duplicate keys, invalid plurals.
 * Usage: node scripts/localization-linter.js [rootDir]
 * Output: JSON lint report.
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());
const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));
const missingKeyDetector = require(path.join(__dirname, 'missing-key-detector.js'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));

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

function countPlaceholders(s) {
  const placeholders = (s.match(/%[sdioxXf]|%\d+\$[sdioxXf]|\{[^}]+\}|\$\{[^}]+\}/g) || []);
  return placeholders.length;
}

function run() {
  const config = configLoader.loadConfig(rootDir);
  const report = { errors: [], warnings: [], summary: {} };
  const { baseFile, baseLanguage } = getBase();
  const files = getFiles();
  const baseParsed = baseFile ? parseFile(baseFile) : null;
  const baseKeys = baseParsed && baseParsed.keys ? Object.keys(baseParsed.keys) : [];
  const seenKeysByFile = {};

  for (const rel of files) {
    const parsed = parseFile(rel);
    if (!parsed || !parsed.keys) continue;
    const keys = Object.keys(parsed.keys);
    const keySet = new Set();
    for (const k of keys) {
      if (keySet.has(k)) {
        report.errors.push({ file: rel, type: 'duplicate_key', key: k });
      }
      keySet.add(k);
    }
    if (baseParsed && baseParsed.keys && rel !== baseFile) {
      const missing = missingKeyDetector.getMissingKeys(baseParsed.keys, parsed.keys);
      for (const key of missing) {
        report.warnings.push({ file: rel, type: 'missing_translation', key });
      }
    }
    for (const [key, value] of Object.entries(parsed.keys)) {
      const baseVal = baseParsed && baseParsed.keys && baseParsed.keys[key];
      if (baseVal != null && countPlaceholders(baseVal) !== countPlaceholders(value)) {
        report.warnings.push({ file: rel, type: 'missing_placeholder', key });
      }
      const openTags = (value.match(/<[^/][^>]*>/g) || []).length;
      const closeTags = (value.match(/<\/[^>]+>/g) || []).length;
      if (openTags !== closeTags) {
        report.warnings.push({ file: rel, type: 'broken_html', key });
      }
    }
    if (parsed.plurals) {
      const validQuantities = ['zero', 'one', 'two', 'few', 'many', 'other'];
      for (const [name, items] of Object.entries(parsed.plurals)) {
        const hasOther = Object.keys(items).includes('other');
        if (!hasOther) report.warnings.push({ file: rel, type: 'invalid_plural_missing_other', key: name });
      }
    }
  }

  report.summary = {
    totalErrors: report.errors.length,
    totalWarnings: report.warnings.length,
    filesAnalyzed: files.length,
    baseKeys: baseKeys.length
  };
  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
