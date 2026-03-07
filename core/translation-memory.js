/**
 * Core translation memory: re-export for use by scripts/adapters.
 */
const path = require('path');
module.exports = require(path.join(__dirname, '..', 'scripts', 'translation-memory.js'));
