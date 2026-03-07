/**
 * Core localization scanner logic. Scripts/localization-scanner.js is the CLI; this exposes programmatic use.
 */
const path = require('path');
const fs = require('fs');

function scan(rootDir, options) {
  const root = path.resolve(rootDir || process.cwd());
  const results = new Set();
  const resultMtimes = {};
  function walkDir(dir, maxDepth, depth) {
    if (depth > maxDepth) return;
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
        if (e.name === 'node_modules' || e.name === '.git' || e.name === '.cache') continue;
        walkDir(full, maxDepth, depth + 1);
      } else {
        const name = e.name.toLowerCase();
        const dirName = path.basename(dir).toLowerCase();
        const ext = path.extname(name);
        if (name === 'strings.xml' && (dirName === 'values' || dirName.startsWith('values-'))) {
          results.add(rel);
          try { resultMtimes[rel] = fs.statSync(full).mtimeMs; } catch (err) {}
        } else if ((name === 'localizable.strings' || ext === '.strings') && dirName.endsWith('.lproj')) {
          results.add(rel);
          try { resultMtimes[rel] = fs.statSync(full).mtimeMs; } catch (err) {}
        } else if (name === 'i18n.json' || ((rel.includes('locales/') || rel.includes('lang/')) && ext === '.json')) {
          results.add(rel);
          try { resultMtimes[rel] = fs.statSync(full).mtimeMs; } catch (err) {}
        } else if (ext === '.po' || ext === '.properties') {
          results.add(rel);
          try { resultMtimes[rel] = fs.statSync(full).mtimeMs; } catch (err) {}
        }
      }
    }
  }
  let adapterFiles = [];
  try {
    const adapters = require(path.join(__dirname, '..', 'adapters', 'index.js'));
    const adapter = adapters.getAdapterFor(root);
    if (adapter && adapter.getLocaleFiles) adapterFiles = adapter.getLocaleFiles(root) || [];
  } catch (e) {}
  if (adapterFiles.length > 0) {
    adapterFiles.forEach((rel) => {
      results.add(rel);
      try {
        const full = path.join(root, rel);
        if (fs.existsSync(full)) resultMtimes[rel] = fs.statSync(full).mtimeMs;
      } catch (err) {}
    });
  } else {
    walkDir(root, 12, 0);
  }
  return { files: [...results].sort(), mtimes: resultMtimes };
}

module.exports = { scan };
