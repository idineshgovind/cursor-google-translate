/**
 * Core translation engine: re-exports translate-with-context and related for use by scripts/adapters.
 * Single entry for translation logic.
 */
const path = require('path');
module.exports = require(path.join(__dirname, '..', 'scripts', 'translate-with-context.js'));
