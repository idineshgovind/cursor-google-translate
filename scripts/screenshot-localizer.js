#!/usr/bin/env node
/**
 * Screenshot localization: OCR visible text, translate, suggest keys.
 * Requires OCR (e.g. tesseract) to be available. Without OCR, outputs instructions.
 *
 * Usage: node scripts/screenshot-localizer.js <screenshot.png> <targetLang> [rootDir]
 * Output: JSON { "strings": [ { "text", "translated", "suggestedKey" } ], "ocrAvailable": boolean }
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const imagePath = process.argv[2];
const targetLang = process.argv[3] || 'en';
const rootDir = path.resolve(process.argv[4] || process.cwd());

function runTesseract(imgPath) {
  const r = spawnSync('tesseract', [imgPath, 'stdout', '-l', 'eng'], { encoding: 'utf8', maxBuffer: 1024 * 1024 });
  if (r.error || r.status !== 0) return null;
  return (r.stdout || '').trim().split(/\n/).map((s) => s.trim()).filter(Boolean);
}

function stringToKey(s) {
  return s.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 40) || 'key';
}

function run() {
  const result = { strings: [], ocrAvailable: false };
  if (!imagePath || !fs.existsSync(path.resolve(imagePath))) {
    result.error = 'Screenshot file not found. Install tesseract for OCR: brew install tesseract';
    process.stdout.write(JSON.stringify(result, null, 2));
    return;
  }
  const absPath = path.isAbsolute(imagePath) ? imagePath : path.join(rootDir, imagePath);
  const lines = runTesseract(absPath);
  if (!lines || lines.length === 0) {
    result.ocrAvailable = false;
    result.message = 'OCR not available or no text detected. Install tesseract: brew install tesseract';
    process.stdout.write(JSON.stringify(result, null, 2));
    return;
  }
  result.ocrAvailable = true;
  const translate = require(path.join(pluginRoot, 'lib', 'translate-api'));
  (async () => {
    for (const text of lines) {
      if (text.length < 2) continue;
      let translated = '';
      try {
        const res = await translate(text, { from: 'auto', to: targetLang });
        translated = res.text;
      } catch (e) {
        translated = text;
      }
      result.strings.push({
        text,
        translated,
        suggestedKey: stringToKey(text)
      });
    }
    process.stdout.write(JSON.stringify(result, null, 2));
  })().catch((e) => {
    process.stderr.write(e.message || String(e));
    process.exit(1);
  });
}

run();
