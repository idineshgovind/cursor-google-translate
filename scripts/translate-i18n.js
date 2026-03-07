#!/usr/bin/env node
/**
 * CLI entry for i18n translation workflow. Forwards to localize-missing.js.
 * Usage: node scripts/translate-i18n.js [rootDir] [--ci] [--dry-run] [ta] [fr] [ja]
 */
const path = require('path');
const { spawnSync } = require('child_process');
const scriptPath = path.join(__dirname, 'localize-missing.js');
const result = spawnSync(process.execPath, [scriptPath, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: process.cwd()
});
process.exit(result.status || 0);
