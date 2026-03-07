#!/usr/bin/env node
/**
 * Analyze relationships: duplicated keys across files, shared keys, unused keys. Output graph (JSON).
 * Usage: node scripts/localization-graph.js [rootDir]
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());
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

function parseFile(rootDir, relPath) {
  const full = path.join(rootDir, relPath);
  if (!fs.existsSync(full)) return { keys: {} };
  const lower = relPath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) return xmlParser.parseXmlFile(full);
  if (lower.endsWith('.json')) return jsonParser.parseJsonFile(full);
  if (lower.endsWith('.strings')) return iosParser.parseStringsFile(full);
  return { keys: {} };
}

function run() {
  const files = JSON.parse(runScript('localization-scanner.js', [rootDir]) || '[]');
  const { baseFile, baseLanguage } = getBase();
  const keyToFiles = {};
  const fileToKeys = {};
  for (const rel of files) {
    const data = parseFile(rootDir, rel);
    const keys = Object.keys(data.keys || {});
    fileToKeys[rel] = keys;
    for (const k of keys) {
      if (!keyToFiles[k]) keyToFiles[k] = [];
      keyToFiles[k].push(rel);
    }
  }
  const duplicatedKeys = Object.entries(keyToFiles).filter(([, files]) => files.length > 1).map(([key, files]) => ({ key, files }));
  const sharedKeys = duplicatedKeys.map((e) => e.key);
  const baseKeys = baseFile ? Object.keys(parseFile(rootDir, baseFile).keys || {}) : [];
  const allKeys = [...new Set(Object.keys(keyToFiles))];
  const keysOnlyInNonBase = allKeys.filter((k) => !baseKeys.includes(k));
  const report = {
    baseFile,
    files,
    keyToFiles,
    fileToKeys,
    duplicatedKeys,
    sharedKeys,
    keysOnlyInNonBase,
    summary: {
      totalFiles: files.length,
      totalKeys: allKeys.length,
      duplicatedCount: duplicatedKeys.length,
      sharedKeysCount: sharedKeys.length
    }
  };
  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
