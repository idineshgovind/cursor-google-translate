#!/usr/bin/env node
/**
 * Preview how the app would look with a target language: simulate translation replacement, no file writes.
 * Usage: node scripts/preview-language.js [rootDir] <language>
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : process.cwd());
const targetLang = process.argv[3] || process.argv[2];
if (!targetLang || targetLang.length > 6 || !/^[a-z-]+$/i.test(targetLang)) {
  process.stderr.write('Usage: node scripts/preview-language.js [rootDir] <language>\n');
  process.exit(1);
}

const configLoader = require(path.join(__dirname, 'config-loader.js'));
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

function getTargetFilePath(baseFile, baseLang, lang) {
  const base = baseFile.replace(/\\/g, '/');
  if (base.includes('/values/') || base.includes('/values-' + baseLang + '/')) {
    return base.replace(/\/values(-[^/]+)?\//, '/values-' + lang + '/');
  }
  if (base.includes('.lproj')) return base.replace(new RegExp('\\/' + baseLang + '\\.lproj\\/'), '/' + lang + '.lproj/');
  return base.replace(new RegExp('\\/' + baseLang + '\\.(json|po|properties)$', 'i'), '/' + lang + '.$1');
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

async function run() {
  const config = configLoader.loadConfig(rootDir);
  const { baseFile, baseLanguage } = getBase();
  const files = JSON.parse(runScript('localization-scanner.js', [rootDir]) || '[]');
  if (!baseFile || !files.includes(baseFile)) {
    process.stdout.write(JSON.stringify({ error: 'Could not detect base language file' }));
    process.exit(1);
  }
  const targetFile = getTargetFilePath(baseFile, baseLanguage, targetLang);
  const baseParsed = parseFile(baseFile);
  const targetParsed = parseFile(targetFile);
  const preview = {};
  for (const [key, baseValue] of Object.entries(baseParsed.keys || {})) {
    const translated = targetParsed.keys && targetParsed.keys[key];
    preview[key] = { source: baseValue, preview: translated != null ? translated : `[${baseValue}]` };
  }
  process.stdout.write(JSON.stringify({ language: targetLang, baseFile, targetFile, preview }, null, 2));
}

run().catch((e) => {
  process.stderr.write(e.message || String(e));
  process.exit(1);
});
