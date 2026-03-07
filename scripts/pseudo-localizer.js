#!/usr/bin/env node
/**
 * Pseudo-localize text for UI layout testing. Preserves placeholders.
 * Usage: node scripts/pseudo-localizer.js "<text>" or read from stdin
 */
const path = require('path');
const placeholderProtector = require(path.join(__dirname, 'placeholder-protector.js'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));

const MAP = {
  a: 'ā', e: 'é', i: 'ī', o: 'ō', u: 'ū',
  A: 'Ā', E: 'É', I: 'Ī', O: 'Ō', U: 'Ū',
  c: 'ĉ', n: 'ñ', s: 'š', w: 'ŵ', l: 'ļ'
};

function pseudoLocalize(text, options) {
  const config = configLoader.loadConfig(process.cwd());
  const patterns = (options && options.placeholderPatterns) || config.placeholderPatterns;
  const { protect, restore } = placeholderProtector;
  const { protected: protectedText, tokens } = protect(text, patterns);
  let result = '';
  for (const c of protectedText) {
    result += MAP[c] || c;
  }
  result = '[' + result + '!!!]';
  return restore(result, tokens);
}

if (require.main === module) {
  const text = process.argv[2];
  if (text) {
    process.stdout.write(pseudoLocalize(text));
  } else {
    const readline = require('readline');
    const rl = readline.createInterface({ input: process.stdin });
    rl.on('line', (line) => process.stdout.write(pseudoLocalize(line) + '\n'));
  }
} else {
  module.exports = { pseudoLocalize };
}
