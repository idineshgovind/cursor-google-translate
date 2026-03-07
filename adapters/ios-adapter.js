/**
 * iOS: en.lproj/Localizable.strings, xx.lproj/Localizable.strings. Uses parsers/ios-strings-parser.
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));

function detect(rootDir) {
  const root = path.resolve(rootDir);
  const iosDir = path.join(root, 'ios');
  if (fs.existsSync(iosDir) && fs.statSync(iosDir).isDirectory()) return true;
  try {
    if (fs.readdirSync(root).some((n) => n.endsWith('.xcodeproj'))) return true;
  } catch (e) {}
  return false;
}

function getLocaleFiles(rootDir) {
  const root = path.resolve(rootDir);
  const results = [];
  function walk(dir, depth) {
    if (depth > 6) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === '.git') continue;
        if (e.name.endsWith('.lproj')) {
          const hasStrings = fs.readdirSync(full).some((n) => n.toLowerCase().endsWith('.strings'));
          if (hasStrings) {
            fs.readdirSync(full).forEach((n) => {
              if (n.toLowerCase().endsWith('.strings')) results.push(path.join(rel, n));
            });
          }
        } else {
          walk(full, depth + 1);
        }
      }
    }
  }
  walk(root, 0);
  return results.sort();
}

function readFile(rootDir, relPath) {
  const full = path.join(path.resolve(rootDir), relPath);
  const out = iosParser.parseStringsFile(full);
  return { keys: out.keys, plurals: {}, comments: out.comments || {} };
}

function writeFile(rootDir, relPath, data) {
  const full = path.join(path.resolve(rootDir), relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, iosParser.buildStrings(data.keys || {}, data.comments || {}), 'utf8');
}

module.exports = { name: 'ios', framework: 'ios', detect, getLocaleFiles, readFile, writeFile };
