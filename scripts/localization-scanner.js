#!/usr/bin/env node
/**
 * Scan repository for localization / language resource files.
 * Detects: Android (values/, values-xx/), Web (locales/*.json, i18n.json), iOS (en.lproj, ta.lproj), generic (*.po, *.yaml, *.json, *.properties).
 * Outputs JSON array of file paths (relative to root).
 * --incremental: only output files that are new or changed (by mtime); updates .cache/scan-cache.json.
 *
 * Usage: node scripts/localization-scanner.js [rootDir] [--incremental]
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const root = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : process.cwd());
const incremental = process.argv.includes('--incremental');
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
      const relNorm = rel;
      if (name === 'strings.xml' && (dirName === 'values' || dirName.startsWith('values-'))) {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      } else if ((name === 'localizable.strings' || (ext === '.strings')) && dirName.endsWith('.lproj')) {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      } else if (name === 'i18n.json') {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      } else if ((relNorm.includes('locales/') || relNorm.includes('locale/')) && ext === '.json') {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      } else if (relNorm.includes('lang/') && ext === '.json') {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      } else if (ext === '.po' || name.endsWith('.pot')) {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      } else if (ext === '.properties') {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      } else if ((ext === '.yaml' || ext === '.yml') && (name.includes('locale') || name.includes('i18n') || name.includes('lang'))) {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      } else if ((name.includes('message') || name.includes('translation') || name.includes('locale')) && ext === '.json') {
        results.add(rel);
        try {
          resultMtimes[rel] = fs.statSync(full).mtimeMs;
        } catch (err) {}
      }
    }
  }
}

let adapterFiles = [];
try {
  const adapters = require(path.join(pluginRoot, 'adapters', 'index.js'));
  const adapter = adapters.getAdapterFor(root);
  if (adapter && adapter.getLocaleFiles) {
    adapterFiles = adapter.getLocaleFiles(root) || [];
  }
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

let outputList = [...results].sort();

if (incremental) {
  const cacheDir = path.join(root, '.cache');
  const cacheFile = path.join(cacheDir, 'scan-cache.json');
  let cache = {};
  try {
    const data = fs.readFileSync(cacheFile, 'utf8');
    cache = JSON.parse(data);
  } catch (e) {}
  const changed = [];
  for (const rel of outputList) {
    const mtime = resultMtimes[rel];
    if (mtime == null) continue;
    if (cache[rel] !== mtime) changed.push(rel);
  }
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify(resultMtimes, null, 0), 'utf8');
  } catch (e) {}
  outputList = changed.sort();
}

process.stdout.write(JSON.stringify(outputList));
