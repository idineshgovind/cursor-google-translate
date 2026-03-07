#!/usr/bin/env node
/**
 * Detect updated strings: base file values that changed (e.g. "Save file" -> "Save the file").
 * Uses git to get previous version of base file, compares keys and returns changed keys with old/new values.
 *
 * Usage: node scripts/change-detector.js <baseFilePath> [rootDir] [baseRef]
 * Output: JSON { "changed": [ { "key", "oldValue", "newValue" } ] }
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const baseFilePath = process.argv[2];
const rootDir = path.resolve(process.argv[3] || process.cwd());
const baseRef = process.argv[4] || 'HEAD';

const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));

function runGit(args) {
  const r = spawnSync('git', args, { cwd: rootDir, encoding: 'utf8', maxBuffer: 1024 * 1024 });
  return r.stdout ? r.stdout.trim() : '';
}

function parseFileAtPath(content, filePath) {
  const lower = (filePath || '').toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) return xmlParser.parseXmlContent(content).keys;
  if (lower.endsWith('.json')) return jsonParser.parseJsonContent(content).keys;
  if (lower.endsWith('.strings')) return iosParser.parseStringsContent(content).keys;
  return {};
}

function detectChanges() {
  const basePath = path.isAbsolute(baseFilePath) ? baseFilePath : path.join(rootDir, baseFilePath);
  const relPath = path.relative(rootDir, basePath);
  let currentContent;
  try {
    currentContent = fs.readFileSync(basePath, 'utf8');
  } catch (e) {
    return { changed: [] };
  }
  const oldContent = runGit(['show', `${baseRef}:${relPath}`]);
  const currentKeys = parseFileAtPath(currentContent, basePath);
  const oldKeys = parseFileAtPath(oldContent, basePath);
  const changed = [];
  for (const [key, newVal] of Object.entries(currentKeys)) {
    const oldVal = oldKeys[key];
    if (oldVal !== undefined && String(oldVal).trim() !== String(newVal).trim()) {
      changed.push({ key, oldValue: oldVal, newValue: newVal });
    }
  }
  return { changed };
}

if (require.main === module) {
  if (!baseFilePath) {
    process.stderr.write('Usage: node change-detector.js <baseFilePath> [rootDir] [baseRef]\n');
    process.exit(1);
  }
  const result = detectChanges();
  process.stdout.write(JSON.stringify(result));
} else {
  module.exports = { detectChanges };
}
