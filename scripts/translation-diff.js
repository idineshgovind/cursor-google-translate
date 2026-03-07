#!/usr/bin/env node
/**
 * Show diff between current translations and proposed (from translation API).
 * Usage: node scripts/translation-diff.js [rootDir] <targetLang> [--dry-run]
 * Output: JSON { "diffs": [ { "key", "current", "proposed" } ], "dryRun": boolean }
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());
const targetLang = process.argv[3];
const dryRun = process.argv.includes('--dry-run');
const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));
const translateWithContext = require(path.join(__dirname, 'translate-with-context.js'));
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
  if (!targetLang) {
    process.stderr.write('Usage: node translation-diff.js [rootDir] <targetLang> [--dry-run]\n');
    process.exit(1);
  }
  const config = configLoader.loadConfig(rootDir);
  const { baseFile, baseLanguage } = getBase();
  const targetFile = baseFile
    .replace(/\/values(-[^/]+)?\//, '/values-' + targetLang + '/')
    .replace(new RegExp('\\/' + baseLanguage + '\\.'), '/' + targetLang + '.');
  const baseParsed = parseFile(baseFile);
  const targetParsed = parseFile(targetFile);
  const diffs = [];
  const baseKeys = baseParsed.keys || {};
  const targetKeys = targetParsed.keys || {};
  for (const [key, sourceVal] of Object.entries(baseKeys)) {
    if (configLoader.shouldIgnoreKey(key, config.ignoreKeys) || configLoader.isLockedKey(key, config.lockedKeys)) continue;
    const current = targetKeys[key];
    const proposed = await translateWithContext(sourceVal, targetLang, (baseParsed.comments || {})[key], {
      placeholderPatterns: config.placeholderPatterns,
      rootDir
    });
    if (current !== proposed) diffs.push({ key, current: current || '', proposed });
  }
  process.stdout.write(JSON.stringify({ targetLang, targetFile, diffs, dryRun }, null, 2));
}

run().catch((e) => {
  process.stderr.write(e.message || String(e));
  process.exit(1);
});
