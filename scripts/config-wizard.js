#!/usr/bin/env node
/**
 * Generate .cursor-google-translate.json from defaults and optional args.
 * Usage: node scripts/config-wizard.js [rootDir] [--source en] [--targets ta,fr,ja] [--deterministic] [--offline]
 * Writes config file; does not overwrite existing keys unless --force.
 */
const path = require('path');
const fs = require('fs');

const rootDir = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : process.cwd());

function getArg(name) {
  const i = process.argv.indexOf(name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : null;
}

const configPath = path.join(rootDir, '.cursor-google-translate.json');
const defaults = {
  sourceLanguage: 'en',
  targetLanguages: [],
  ignoreKeys: [],
  lockedKeys: [],
  fallbackLanguage: 'en',
  maxLength: {},
  deterministic: false,
  offlineMode: false
};

let existing = {};
if (fs.existsSync(configPath)) {
  try {
    existing = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (e) {}
}

const force = process.argv.includes('--force');
const source = getArg('--source') || existing.sourceLanguage || defaults.sourceLanguage;
const targetsStr = getArg('--targets');
const targetLanguages = targetsStr ? targetsStr.split(',').map((s) => s.trim()).filter(Boolean) : (existing.targetLanguages || defaults.targetLanguages);
const deterministic = process.argv.includes('--deterministic') ? true : (existing.deterministic ?? defaults.deterministic);
const offlineMode = process.argv.includes('--offline') ? true : (existing.offlineMode ?? defaults.offlineMode);

const config = force
  ? {
      sourceLanguage: source,
      targetLanguages,
      ignoreKeys: existing.ignoreKeys || defaults.ignoreKeys,
      lockedKeys: existing.lockedKeys || defaults.lockedKeys,
      fallbackLanguage: existing.fallbackLanguage || defaults.fallbackLanguage,
      maxLength: existing.maxLength || defaults.maxLength,
      deterministic,
      offlineMode
    }
  : {
      ...defaults,
      ...existing,
      sourceLanguage: source,
      targetLanguages: targetLanguages.length ? targetLanguages : (existing.targetLanguages || defaults.targetLanguages),
      deterministic,
      offlineMode
    };

fs.mkdirSync(rootDir, { recursive: true });
fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
process.stdout.write(JSON.stringify({ message: 'Config written', path: configPath, config }, null, 2));
