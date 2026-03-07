/**
 * Parse iOS Localizable.strings and similar .strings files.
 * Format: "key" = "value"; or 'key' = 'value';
 * Extracts keys and values, preserves structure.
 */
const fs = require('fs');
const path = require('path');

function parseStringsFile(filePath) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  let content;
  try {
    content = fs.readFileSync(abs, 'utf8');
  } catch (e) {
    return { keys: {}, raw: '' };
  }
  return parseStringsContent(content);
}

function parseStringsContent(content) {
  const keys = {};
  const comments = {};
  // Match /* comment */ then "key" = "value";
  const regex = /\/\*([\s\S]*?)\*\/\s*["']([^"']*)["']\s*=\s*["']((?:[^"']|\\.)*)["']\s*;/g;
  let m;
  while ((m = regex.exec(content)) !== null) {
    comments[m[2]] = m[1].trim();
    keys[m[2]] = unescapeString(m[3]);
  }
  // Entries without comment
  const noCommentRegex = /(?:^|\n)\s*["']([^"']*)["']\s*=\s*["']((?:[^"']|\\.)*)["']\s*;/g;
  while ((m = noCommentRegex.exec(content)) !== null) {
    if (keys[m[1]] === undefined) keys[m[1]] = unescapeString(m[2]);
  }
  return { keys, comments, raw: content };
}

function unescapeString(s) {
  return s.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\n/g, '\n').replace(/\\\n/g, '\n');
}

function escapeString(s) {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

function buildStrings(keys, comments) {
  const lines = [];
  const commentMap = comments || {};
  for (const [k, v] of Object.entries(keys)) {
    if (commentMap[k]) lines.push(`/* ${commentMap[k]} */`);
    lines.push(`"${k}" = "${escapeString(v)}";`);
  }
  return lines.join('\n');
}

module.exports = { parseStringsFile, parseStringsContent, buildStrings, escapeString, unescapeString };
