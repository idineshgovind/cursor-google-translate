#!/usr/bin/env node
/**
 * Compare base language keys against target language keys.
 * Returns list of keys present in base but missing (or empty) in target.
 *
 * Usage: node scripts/missing-key-detector.js '<baseKeysJson>' '<targetKeysJson>'
 * Or reads from stdin: { "base": {"k1":"v1"}, "target": {"k1":"v1"} } -> ["k2"]
 */
const path = require('path');

function getMissingKeys(baseKeys, targetKeys) {
  const base = typeof baseKeys === 'string' ? JSON.parse(baseKeys) : baseKeys;
  const target = typeof targetKeys === 'string' ? JSON.parse(targetKeys) : targetKeys;
  const missing = [];
  for (const key of Object.keys(base)) {
    const targetVal = target[key];
    if (targetVal === undefined || targetVal === null || String(targetVal).trim() === '') {
      missing.push(key);
    }
  }
  return missing;
}

function getMissingKeysWithValues(baseKeysObj, targetKeysObj) {
  const missing = [];
  for (const [key, value] of Object.entries(baseKeysObj)) {
    const targetVal = targetKeysObj[key];
    if (targetVal === undefined || targetVal === null || String(targetVal).trim() === '') {
      missing.push({ key, value });
    }
  }
  return missing;
}

module.exports = { getMissingKeys, getMissingKeysWithValues };

if (require.main === module) {
  const baseJson = process.argv[2];
  const targetJson = process.argv[3];
  if (!baseJson || !targetJson) {
    process.stderr.write('Usage: node missing-key-detector.js \'<baseKeysJson>\' \'<targetKeysJson>\'\n');
    process.exit(1);
  }
  const missing = getMissingKeys(baseJson, targetJson);
  process.stdout.write(JSON.stringify(missing));
}
