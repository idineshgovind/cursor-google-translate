#!/usr/bin/env node
/**
 * Extract hardcoded UI strings from source files. Supports Android, React, Flutter.
 * Output: JSON array of { file, line, key, value, replacement } or merge into base language file.
 *
 * Usage: node scripts/string-extractor.js [rootDir] [--output json|merge]
 */
const path = require('path');
const fs = require('fs');

const rootDir = path.resolve(process.argv[2] || process.cwd());
const outputMode = process.argv.includes('--merge') ? 'merge' : (process.argv[3] === 'merge' ? 'merge' : 'json');

const PATTERNS = [
  // Android: Text("..."), setText("..."), getString(R.string.x)
  { re: /Text\s*\(\s*["']([^"']{2,}?)["']\s*\)/g, keyFromValue: true, prefix: 'text' },
  { re: /\.setText\s*\(\s*["']([^"']{2,}?)["']\s*\)/g, keyFromValue: true, prefix: 'label' },
  { re: /contentDescription\s*=\s*["']([^"']{2,}?)["']/g, keyFromValue: true, prefix: 'content_desc' },
  { re: /hint\s*=\s*["']([^"']{2,}?)["']/g, keyFromValue: true, prefix: 'hint' },
  // Kotlin
  { re: /text\s*=\s*["']([^"']{2,}?)["']/g, keyFromValue: true, prefix: 'text' },
  // React: "..." or '...' as JSX text or in translate calls
  { re: />\s*["']([^"']{2,}?)["']\s*</g, keyFromValue: true, prefix: 'ui' },
  { re: /t\s*\(\s*["']([^"']+)["']\s*\)/g, keyFromKey: true, prefix: '' },
  { re: /useTranslation\(\)[^>]*>([^<]{2,}?)</g, keyFromValue: true, prefix: 'ui' },
  // Flutter
  { re: /Text\s*\(\s*["']([^"']{2,}?)["']\s*\)/g, keyFromValue: true, prefix: 'text' },
  { re: /label\s*:\s*["']([^"']{2,}?)["']/g, keyFromValue: true, prefix: 'label' },
  { re: /hintText\s*:\s*["']([^"']{2,}?)["']/g, keyFromValue: true, prefix: 'hint' },
];

function stringToKey(s, prefix) {
  const key = s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 50);
  return (prefix ? prefix + '_' : '') + (key || 'key');
}

function extractFromContent(content, filePath) {
  const results = [];
  const seen = new Set();
  for (const { re, keyFromValue, keyFromKey, prefix } of PATTERNS) {
    let m;
    re.lastIndex = 0;
    while ((m = re.exec(content)) !== null) {
      const value = (m[1] || m[0]).trim();
      if (value.length < 2 || value.length > 200) continue;
      const sig = filePath + ':' + value;
      if (seen.has(sig)) continue;
      seen.add(sig);
      const key = keyFromKey ? value : stringToKey(value, prefix);
      results.push({
        file: filePath,
        match: m[0],
        key: key,
        value: value,
        replacement: keyFromValue ? `stringResource(R.string.${key})` : null
      });
    }
  }
  return results;
}

function walkDir(dir, extList, maxDepth, depth, files) {
  if (depth > maxDepth) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    const rel = path.relative(rootDir, full);
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === '.git' || e.name === 'build') continue;
      walkDir(full, extList, maxDepth, depth + 1, files);
    } else if (extList.some((ext) => e.name.endsWith(ext))) {
      files.push(rel);
    }
  }
}

function run() {
  const exts = ['.kt', '.java', '.xml', '.tsx', '.jsx', '.dart', '.swift'];
  const files = [];
  walkDir(rootDir, exts, 8, 0, files);
  const all = [];
  for (const rel of files) {
    const full = path.join(rootDir, rel);
    try {
      const content = fs.readFileSync(full, 'utf8');
      all.push(...extractFromContent(content, rel));
    } catch (e) {}
  }
  if (outputMode === 'json') {
    process.stdout.write(JSON.stringify(all, null, 2));
    return;
  }
  process.stdout.write(JSON.stringify({ extracted: all.length, entries: all }));
}

run();
