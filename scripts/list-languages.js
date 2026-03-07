#!/usr/bin/env node
/**
 * Output supported language codes (one per line). No extra logs.
 * Usage: node scripts/list-languages.js
 */
const path = require('path');
const languages = require(path.join(__dirname, '..', 'lib', 'translate-api', 'languages.js'));
const codes = Object.keys(languages).filter((k) => k !== 'auto' && typeof languages[k] === 'string');
process.stdout.write(codes.sort().join('\n'));
