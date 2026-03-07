#!/usr/bin/env node
/**
 * Detect new or changed strings using git diff (e.g. compared to main branch).
 * Returns list of files with changes and optionally the added/changed key-value pairs.
 *
 * Usage: node scripts/git-change-scanner.js [rootDir] [baseRef]
 * baseRef defaults to HEAD (or use main, origin/main, etc.)
 * Output: JSON { "files": [...], "addedOrChangedKeys": { "path": ["key1", ...] } }
 */
const path = require('path');
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');

const root = path.resolve(process.argv[2] || process.cwd());
const baseRef = process.argv[3] || 'HEAD';

const pluginRoot = path.resolve(__dirname, '..');
const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));

function runGit(args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1024 * 1024 });
  if (r.error) return null;
  return r.stdout ? r.stdout.trim() : '';
}

function getChangedFiles() {
  const out = runGit(['diff', '--name-only', baseRef]);
  if (!out) return [];
  return out.split(/\n/).filter(Boolean);
}

function getDiffContent(filePath) {
  const out = runGit(['diff', baseRef, '--', filePath]);
  return out || '';
}

function parseLocalizationFile(rootDir, filePath) {
  const full = path.join(rootDir, filePath);
  if (!fs.existsSync(full)) return { keys: {} };
  const lower = filePath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) {
    const c = fs.readFileSync(full, 'utf8');
    const p = xmlParser.parseXmlContent(c);
    return { keys: p.keys, plurals: p.plurals };
  }
  if (lower.endsWith('.json') && (lower.includes('locale') || lower.includes('lang'))) {
    const { keys } = jsonParser.parseJsonFile(full);
    return { keys };
  }
  if (lower.endsWith('.strings')) {
    const { keys } = iosParser.parseStringsFile(full);
    return { keys };
  }
  return { keys: {} };
}

function extractAddedKeysFromDiff(diffOutput, fileType) {
  const added = [];
  const lines = diffOutput.split('\n');
  let inHunk = false;
  for (const line of lines) {
    if (line.startsWith('+') && !line.startsWith('+++')) {
      const content = line.slice(1).trim();
      if (fileType === 'android' && content.includes('name="')) {
        const m = content.match(/name="([^"]+)"/);
        if (m) added.push(m[1]);
      }
      if (fileType === 'json' && content.includes('"') && !content.startsWith('//')) {
        const m = content.match(/"([^"]+)":\s*"/);
        if (m) added.push(m[1]);
      }
      if (fileType === 'ios' && content.includes('=')) {
        const m = content.match(/^"?([^"=]+)"?\s*=/);
        if (m) added.push(m[1].trim());
      }
    }
  }
  return added;
}

function detectFileType(filePath) {
  const lower = filePath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) return 'android';
  if (lower.endsWith('.strings')) return 'ios';
  if (lower.endsWith('.json') && (lower.includes('locale') || lower.includes('lang'))) return 'json';
  return null;
}

function scan() {
  const changed = getChangedFiles();
  const localizationFiles = changed.filter((f) => detectFileType(f));
  const result = { files: localizationFiles, addedOrChangedKeys: {} };
  for (const file of localizationFiles) {
    const diff = getDiffContent(file);
    const type = detectFileType(file);
    const keys = extractAddedKeysFromDiff(diff, type);
    if (keys.length) result.addedOrChangedKeys[file] = keys;
  }
  return result;
}

if (require.main === module) {
  const result = scan();
  process.stdout.write(JSON.stringify(result));
} else {
  module.exports = { scan, getChangedFiles, getDiffContent, extractAddedKeysFromDiff };
}
