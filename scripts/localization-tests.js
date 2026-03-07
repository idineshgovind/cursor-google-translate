#!/usr/bin/env node
/**
 * Localization validation tests: placeholders preserved, HTML balanced, ICU valid, plurals valid, non-empty.
 * Usage: node scripts/localization-tests.js [rootDir]
 * Output: JSON validation report.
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
  if (typeof s !== 'string') return 0;
  return (s.match(/%[sdioxXf]|%\d+\$[sdioxXf]|\{[^}]+\}|\$\{[^}]+\}/g) || []).length;
}

function isHtmlBalanced(s) {
  if (typeof s !== 'string') return true;
  const open = [];
  const re = /<\/?([a-z][a-z0-9]*)\b[^>]*\/?>/gi;
  let m;
  while ((m = re.exec(s)) !== null) {
    if (m[0].endsWith('/>')) continue;
    if (m[0].startsWith('</')) {
      const name = m[1].toLowerCase();
      if (open.length && open[open.length - 1] === name) open.pop();
    } else {
      open.push(m[1].toLowerCase());
    }
  }
  return open.length === 0;
}

function hasValidIcu(s) {
  if (typeof s !== 'string') return true;
  const brace = (s.match(/{/g) || []).length;
  const close = (s.match(/}/g) || []).length;
  return brace === close;
}

function run() {
  const report = { passed: true, results: [], errors: [], summary: {} };
  const { baseFile, baseLanguage } = getBase();
  const files = getFiles();
  const baseParsed = baseFile ? parseFile(baseFile) : null;
  const baseKeys = baseParsed && baseParsed.keys ? baseParsed.keys : {};

  for (const rel of files) {
    const parsed = parseFile(rel);
    if (!parsed || !parsed.keys) continue;
    const lang = rel.includes('values-') ? rel.match(/values-([a-z-]+)/)?.[1] : rel.match(/([a-z-]+)\.(json|strings)/)?.[1] || '';

    for (const [key, value] of Object.entries(parsed.keys)) {
      const baseValue = baseKeys[key];
      const result = { file: rel, key, value: value ? String(value).slice(0, 80) : '' };

      if (value === undefined || value === null || String(value).trim() === '') {
        report.errors.push({ ...result, test: 'not_empty', message: 'Translation is empty' });
        report.passed = false;
      }
      if (baseValue !== undefined && countPlaceholders(baseValue) !== countPlaceholders(value)) {
        report.errors.push({ ...result, test: 'placeholders_preserved', message: 'Placeholder count differs from base' });
        report.passed = false;
      }
      if (!isHtmlBalanced(String(value))) {
        report.errors.push({ ...result, test: 'html_balanced', message: 'HTML tags are not balanced' });
        report.passed = false;
      }
      if (!hasValidIcu(String(value))) {
        report.errors.push({ ...result, test: 'icu_valid', message: 'ICU message braces unbalanced' });
        report.passed = false;
      }
    }

    const plurals = parsed.plurals || {};
    for (const [name, items] of Object.entries(plurals)) {
      const required = ['other'];
      for (const q of required) {
        if (!items[q] || String(items[q]).trim() === '') {
          report.errors.push({ file: rel, key: name, test: 'plural_valid', message: `Plural '${q}' is missing or empty` });
          report.passed = false;
        }
      }
    }
  }

  let missingCount = 0;
  if (baseFile && baseParsed && baseParsed.keys) {
    for (const rel of files) {
      if (rel === baseFile) continue;
      const p = parseFile(rel);
      if (!p || !p.keys) continue;
      const missing = missingKeyDetector.getMissingKeys(baseParsed.keys, p.keys);
      missingCount += missing.length;
    }
  }
  if (missingCount > 0) {
    report.errors.push({ test: 'missing_translations', message: `${missingCount} keys missing across locales` });
    report.passed = false;
  }

  report.summary = { totalErrors: report.errors.length, passed: report.passed };
  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
