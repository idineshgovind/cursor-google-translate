#!/usr/bin/env node
/**
 * Performance profiling: scan time, detector time, memory size.
 * Usage: node scripts/localization-profile.js [rootDir]
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());

function runScript(name, args) {
  const start = Date.now();
  const r = spawnSync(process.execPath, [path.join(__dirname, name), ...args], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024
  });
  const elapsed = Date.now() - start;
  return { stdout: r.stdout ? r.stdout.trim() : '', elapsed };
}

function run() {
  const report = { scanTimeMs: 0, detectorTimeMs: 0, memoryEntries: 0, summary: '' };

  const scanResult = runScript('localization-scanner.js', [rootDir]);
  report.scanTimeMs = scanResult.elapsed;
  let fileCount = 0;
  try {
    fileCount = JSON.parse(scanResult.stdout || '[]').length;
  } catch (e) {}

  const detectorResult = runScript('project-language-detector.js', [rootDir]);
  report.detectorTimeMs = detectorResult.elapsed;

  const memory = require(path.join(__dirname, 'translation-memory.js'));
  const mem = memory.load();
  report.memoryEntries = Object.keys(mem).reduce((a, k) => a + (mem[k] && typeof mem[k] === 'object' ? Object.keys(mem[k]).length : 0), 0);

  report.summary = `Scan: ${report.scanTimeMs}ms (${fileCount} files), Detector: ${report.detectorTimeMs}ms. Memory: ${report.memoryEntries} entries.`;
  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
