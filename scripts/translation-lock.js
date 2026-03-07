/**
 * Lock translation files during localization to prevent concurrent updates. Detect merge conflicts.
 * Usage: require and call acquireLock(rootDir), releaseLock(rootDir). Check for conflict markers before write.
 */
const path = require('path');
const fs = require('fs');

const LOCK_FILE = '.translation-lock';

function getLockPath(rootDir) {
  return path.join(path.resolve(rootDir || process.cwd()), LOCK_FILE);
}

function acquireLock(rootDir) {
  const lockPath = getLockPath(rootDir);
  try {
    const pid = process.pid;
    const payload = JSON.stringify({ pid, started: new Date().toISOString() });
    fs.writeFileSync(lockPath, payload, 'utf8');
    return true;
  } catch (e) {
    return false;
  }
}

function releaseLock(rootDir) {
  const lockPath = getLockPath(rootDir);
  try {
    if (fs.existsSync(lockPath)) fs.unlinkSync(lockPath);
    return true;
  } catch (e) {
    return false;
  }
}

function isLocked(rootDir) {
  return fs.existsSync(getLockPath(rootDir));
}

const CONFLICT_MARKERS = ['<<<<<<<', '=======', '>>>>>>>'];

function hasConflictMarkers(content) {
  if (typeof content !== 'string') return false;
  return CONFLICT_MARKERS.some((m) => content.includes(m));
}

function detectConflictsInFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    if (!hasConflictMarkers(content)) return [];
    const lines = content.split('\n');
    const conflicts = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('<<<<<<<')) conflicts.push({ line: i + 1, file: filePath });
    }
    return conflicts;
  } catch (e) {
    return [];
  }
}

function detectConflictsInProject(rootDir, localeFileList) {
  const root = path.resolve(rootDir);
  const list = localeFileList || [];
  const conflicts = [];
  for (const rel of list) {
    const full = path.join(root, rel);
    conflicts.push(...detectConflictsInFile(full).map((c) => ({ ...c, file: rel })));
  }
  return conflicts;
}

module.exports = { acquireLock, releaseLock, isLocked, getLockPath, hasConflictMarkers, detectConflictsInFile, detectConflictsInProject, LOCK_FILE };
