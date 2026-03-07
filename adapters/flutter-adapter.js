/**
 * Flutter: typically l10n/*.arb or lib/l10n. For this plugin we treat JSON/YAML locale files under common paths.
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));

function detect(rootDir) {
  const root = path.resolve(rootDir);
  if (fs.existsSync(path.join(root, 'pubspec.yaml'))) return true;
  return false;
}

function getLocaleFiles(rootDir) {
  const root = path.resolve(rootDir);
  const results = [];
  const dirs = ['lib/l10n', 'l10n', 'assets/locales', 'locales'];
  for (const d of dirs) {
    const full = path.join(root, d);
    if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) continue;
    try {
      for (const name of fs.readdirSync(full)) {
        const ext = path.extname(name).toLowerCase();
        if (ext === '.json' || ext === '.yaml' || ext === '.yml' || name.endsWith('.arb')) {
          results.push(path.join(d, name).replace(/\\/g, '/'));
        }
      }
    } catch (e) {}
  }
  if (results.length === 0) {
    const loc = path.join(root, 'locales');
    if (fs.existsSync(loc)) {
      fs.readdirSync(loc).forEach((n) => {
        if (n.endsWith('.json')) results.push(path.join('locales', n));
      });
    }
  }
  return results.sort();
}

function readFile(rootDir, relPath) {
  const full = path.join(path.resolve(rootDir), relPath);
  const lower = relPath.toLowerCase();
  if (lower.endsWith('.json')) {
    const out = jsonParser.parseJsonFile(full);
    return { keys: out.keys, plurals: {}, comments: {} };
  }
  return { keys: {}, plurals: {}, comments: {} };
}

function writeFile(rootDir, relPath, data) {
  const full = path.join(path.resolve(rootDir), relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  if (relPath.toLowerCase().endsWith('.json')) {
    fs.writeFileSync(full, jsonParser.buildJson(data.keys || {}), 'utf8');
  }
}

module.exports = { name: 'flutter', framework: 'flutter', detect, getLocaleFiles, readFile, writeFile };
