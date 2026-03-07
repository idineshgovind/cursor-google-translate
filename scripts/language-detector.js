#!/usr/bin/env node
/**
 * Detect language of text and output human-readable "Detected language: <Name>".
 * Uses existing detect-language.js logic; maps ISO code to name via config/languages.json.
 *
 * Usage: node scripts/language-detector.js "<text>" [rootDir]
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[3] || process.cwd());
const text = process.argv[2];

if (!text) {
  process.stderr.write('Usage: node scripts/language-detector.js "<text>" [rootDir]\n');
  process.exit(1);
}

const r = spawnSync(process.execPath, [path.join(__dirname, 'detect-language.js'), text, rootDir], {
  encoding: 'utf8',
  maxBuffer: 1024 * 1024,
  cwd: rootDir
});

const code = (r.stdout || '').trim() || 'en';
let name = 'Unknown';
try {
  const langPath = path.join(pluginRoot, 'config', 'languages.json');
  const langMap = JSON.parse(fs.readFileSync(langPath, 'utf8'));
  name = langMap[code] || code;
} catch (e) {}

process.stdout.write('Detected language: ' + name + '\n');
