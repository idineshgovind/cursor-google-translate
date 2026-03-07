#!/usr/bin/env node
/**
 * Translation script. Supports optional context for better quality.
 * Usage: node scripts/translate.js "<text>" "<target_lang>" [context]
 * Example: node scripts/translate.js "Save" "ta" "button label"
 */

const path = require('path');
const { translateWithContext } = require(path.join(__dirname, 'translate-with-context.js'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));

const text = process.argv[2];
const targetLang = process.argv[3] || 'en';
const context = process.argv[4] || '';
const rootDir = process.argv[5] || process.cwd();

if (!text) {
  process.stderr.write('Usage: node translate.js "<text>" "<target_lang>" [context] [rootDir]\n');
  process.exit(1);
}

const resolvedRoot = path.resolve(rootDir);
const config = configLoader.loadConfig(resolvedRoot);
translateWithContext(text, targetLang, context || undefined, {
  rootDir: resolvedRoot,
  placeholderPatterns: config.placeholderPatterns
})
  .then((result) => {
    process.stdout.write(result);
  })
  .catch((err) => {
    const msg = [err.code, err.message].filter(Boolean).join(': ') || String(err);
    process.stderr.write(msg);
    process.exit(1);
  });
