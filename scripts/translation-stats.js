/**
 * Run-scoped translation health metrics: total strings, memory hits, API calls, failed, retries.
 * Reset at start of localization run; report scripts can read and output.
 */
const path = require('path');
const fs = require('fs');

let stats = {
  totalStrings: 0,
  memoryHits: 0,
  apiCalls: 0,
  failedTranslations: 0,
  retriesPerformed: 0,
  skippedOffline: 0
};

function reset() {
  stats = {
    totalStrings: 0,
    memoryHits: 0,
    apiCalls: 0,
    failedTranslations: 0,
    retriesPerformed: 0,
    skippedOffline: 0
  };
}

function get() {
  return { ...stats };
}

function recordTotal(n) {
  stats.totalStrings += n;
}

function recordMemoryHit() {
  stats.memoryHits++;
}

function recordApiCall() {
  stats.apiCalls++;
}

function recordFailed() {
  stats.failedTranslations++;
}

function recordRetry() {
  stats.retriesPerformed++;
}

function recordSkippedOffline() {
  stats.skippedOffline++;
}

function saveToFile(rootDir) {
  const dir = path.join(path.resolve(rootDir || process.cwd()), '.cache');
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'translation-run-stats.json'), JSON.stringify(get(), null, 2), 'utf8');
  } catch (e) {}
}

function loadFromFile(rootDir) {
  const file = path.join(path.resolve(rootDir || process.cwd()), '.cache', 'translation-run-stats.json');
  try {
    const data = fs.readFileSync(file, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return null;
  }
}

module.exports = { get, reset, recordTotal, recordMemoryHit, recordApiCall, recordFailed, recordRetry, recordSkippedOffline, saveToFile, loadFromFile };
