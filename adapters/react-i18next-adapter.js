/**
 * React / i18next: locales/*.json, lang/*.json, i18n.json. Uses parsers/json-parser.
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));

function detect(rootDir) {
  const root = path.resolve(rootDir);
  if (fs.existsSync(path.join(root, 'package.json'))) {
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
      if (pkg.dependencies?.react || pkg.dependencies?.['react-dom'] || pkg.dependencies?.i18next) return true;
    } catch (e) {}
  }
  const loc = path.join(root, 'locales');
  const lang = path.join(root, 'lang');
  return fs.existsSync(loc) || fs.existsSync(lang) || fs.existsSync(path.join(root, 'i18n.json'));
}

function getLocaleFiles(rootDir) {
  const root = path.resolve(rootDir);
  const results = [];
  function walk(dir, depth) {
    if (depth > 4) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (e.isFile() && e.name.endsWith('.json') && (rel.includes('locales/') || rel.includes('locale/') || rel.includes('lang/') || e.name === 'i18n.json')) {
        results.push(rel);
      } else if (e.isDirectory() && e.name !== 'node_modules' && e.name !== '.git') {
        walk(full, depth + 1);
      }
    }
  }
  walk(root, 0);
  return results.sort();
}

function readFile(rootDir, relPath) {
  const full = path.join(path.resolve(rootDir), relPath);
  const out = jsonParser.parseJsonFile(full);
  return { keys: out.keys, plurals: {}, comments: {} };
}

function writeFile(rootDir, relPath, data) {
  const full = path.join(path.resolve(rootDir), relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, jsonParser.buildJson(data.keys || {}), 'utf8');
}

module.exports = { name: 'react-i18next', framework: 'react', detect, getLocaleFiles, readFile, writeFile };
