#!/usr/bin/env node
/**
 * Detect language of text. Uses the local translate API (from lib/translate-api).
 * Outputs only the ISO language code (e.g. en, ta, fr).
 * If detection fails or confidence low, fallback to configured sourceLanguage (optional rootDir).
 *
 * Usage: node scripts/detect-language.js "<text>" [rootDir]
 */
const path = require('path');
const translate = require(path.join(__dirname, '..', 'lib', 'translate-api'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));

const text = process.argv[2];
const rootDir = process.argv[3];
if (!text) {
  process.stderr.write('Usage: node detect-language.js "<text>" [rootDir]\n');
  process.exit(1);
}

function getFallback() {
  if (rootDir) {
    const config = configLoader.loadConfig(rootDir);
    return config.sourceLanguage || 'en';
  }
  return 'en';
}

translate(text, { from: 'auto', to: 'en' })
  .then((result) => {
    const iso = result.from && result.from.language && result.from.language.iso;
    process.stdout.write(iso || getFallback());
  })
  .catch((err) => {
    process.stdout.write(getFallback());
    process.stderr.write((err.code || '') + (err.message ? ': ' + err.message : '') + '\n');
  });
