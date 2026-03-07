#!/usr/bin/env node
/**
 * Migrate older project structures to latest plugin format: config, translation memory, locale file structure.
 * Usage: node scripts/upgrade-localization-structure.js [rootDir] [--dry-run]
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : process.cwd());
const dryRun = process.argv.includes('--dry-run');

const configLoader = require(path.join(__dirname, 'config-loader.js'));

function run() {
  const report = { updated: [], dryRun, messages: [] };

  const configPath = path.join(rootDir, '.cursor-google-translate.json');
  if (fs.existsSync(configPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      const updated = { ...raw };
      let changed = false;
      if (updated.deterministic === undefined) {
        updated.deterministic = false;
        changed = true;
      }
      if (updated.offlineMode === undefined) {
        updated.offlineMode = false;
        changed = true;
      }
      if (updated.maxLength === undefined || typeof updated.maxLength !== 'object') {
        updated.maxLength = {};
        changed = true;
      }
      if (changed && !dryRun) {
        fs.writeFileSync(configPath, JSON.stringify(updated, null, 2), 'utf8');
        report.updated.push('config');
      }
      if (changed) report.messages.push('Config format updated (deterministic, offlineMode, maxLength)');
    } catch (e) {
      report.messages.push('Config read/write error: ' + e.message);
    }
  } else {
    report.messages.push('No config file; run config-wizard to create one.');
  }

  const cacheDir = path.join(rootDir, '.cache');
  if (!fs.existsSync(cacheDir) && !dryRun) {
    fs.mkdirSync(cacheDir, { recursive: true });
    report.updated.push('.cache/');
  }

  report.summary = report.updated.length ? `Updated: ${report.updated.join(', ')}` : 'Nothing to upgrade';
  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
