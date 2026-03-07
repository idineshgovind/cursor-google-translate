#!/usr/bin/env node
/**
 * Batch translate multiple strings. Target language first, then JSON array (arg or stdin).
 * Uses translateWithContext (memory, glossary, retry). Outputs JSON array of translated strings.
 *
 * Usage:
 *   node scripts/batch-translate.js ta '["Hello","World"]'
 *   echo '["Hello","World"]' | node scripts/batch-translate.js ta
 */
const path = require('path');
const readline = require('readline');
const translateWithContext = require(path.join(__dirname, 'translate-with-context.js'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));

const targetLang = process.argv[2] || 'en';
const jsonArg = process.argv[3];
const rootDir = process.cwd();
const config = configLoader.loadConfig(rootDir);

function translateOne(text) {
  return translateWithContext(text, targetLang, '', {
    rootDir,
    placeholderPatterns: config.placeholderPatterns || []
  });
}

function run(inputArr) {
  if (!Array.isArray(inputArr) || inputArr.length === 0) {
    process.stdout.write(JSON.stringify([]));
    return;
  }
  Promise.all(inputArr.map((item) => translateOne(String(item))))
    .then((results) => {
      process.stdout.write(JSON.stringify(results));
    })
    .catch((err) => {
      process.stderr.write(err.message || String(err));
      process.exit(1);
    });
}

function parseAndRun(data) {
  try {
    const arr = typeof data === 'string' ? JSON.parse(data) : data;
    run(Array.isArray(arr) ? arr : []);
  } catch (e) {
    process.stderr.write('Invalid JSON array\n');
    process.exit(1);
  }
}

if (jsonArg !== undefined) {
  parseAndRun(jsonArg);
} else {
  const rl = readline.createInterface({ input: process.stdin });
  let buf = '';
  rl.on('line', (line) => { buf += line; });
  rl.on('close', () => parseAndRun(buf || '[]'));
}
