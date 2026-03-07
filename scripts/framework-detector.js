#!/usr/bin/env node
/**
 * Detect project framework for localization (Android, Flutter, React, Next.js, iOS).
 * Usage: node scripts/framework-detector.js [rootDir]
 * Output: JSON { "framework": "android"|"flutter"|"react"|"next"|"ios"|"unknown", "paths": [...] }
 */
const path = require('path');
const fs = require('fs');

const root = path.resolve(process.argv[2] || process.cwd());
const paths = [];

function hasFile(rel) {
  const full = path.join(root, rel);
  const ok = fs.existsSync(full);
  if (ok) paths.push(rel);
  return ok;
}

function detect() {
  if (hasFile('android/build.gradle') || hasFile('app/build.gradle') || hasFile('build.gradle')) return 'android';
  if (hasFile('pubspec.yaml')) return 'flutter';
  if (hasFile('package.json')) {
    let pkg;
    try {
      pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    } catch (e) {}
    if (pkg && (pkg.dependencies?.next || (pkg.dependencies?.react && pkg.dependencies?.['next']))) return 'next';
    if (pkg && (pkg.dependencies?.react || pkg.dependencies?.['react-dom'])) return 'react';
  }
  try {
    if (fs.existsSync(path.join(root, 'ios')) && fs.statSync(path.join(root, 'ios')).isDirectory()) return 'ios';
    const list = fs.readdirSync(root);
    if (list.some((n) => n.endsWith('.xcodeproj'))) return 'ios';
  } catch (e) {}
  return 'unknown';
}

const framework = detect();
process.stdout.write(JSON.stringify({ framework, paths }));
