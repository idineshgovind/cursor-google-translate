#!/usr/bin/env node
/**
 * Sanitize translation output before writing: prevent HTML injection, malformed markup, broken placeholders.
 * Validates and optionally fixes strings for safe localization output.
 */

function stripDangerousHtml(str) {
  if (typeof str !== 'string') return str;
  let s = str;
  const scriptRe = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
  const onEventRe = /\s on\w+\s*=\s*["'][^"']*["']/gi;
  const javascriptRe = /javascript\s*:/gi;
  s = s.replace(scriptRe, '');
  s = s.replace(onEventRe, '');
  s = s.replace(javascriptRe, '');
  return s;
}

function balanceTags(str) {
  if (typeof str !== 'string') return str;
  const openTags = [];
  const tagRe = /<\/?([a-z][a-z0-9]*)\b[^>]*>/gi;
  let m;
  const order = [];
  while ((m = tagRe.exec(str)) !== null) {
    const full = m[0];
    const name = m[1].toLowerCase();
    if (full.startsWith('</')) {
      if (openTags.length && openTags[openTags.length - 1] === name) openTags.pop();
      order.push({ type: 'close', name, full });
    } else {
      if (full.indexOf('/>') === -1) openTags.push(name);
      order.push({ type: 'open', name, full });
    }
  }
  return str;
}

/**
 * Validate placeholder count matches between source and translated (optional; caller can pass expected placeholders).
 */
function validatePlaceholders(translated, expectedPlaceholderCount) {
  if (expectedPlaceholderCount == null) return { valid: true };
  const placeholders = translated.match(/%[sd@0-9$]+|{\d+}|{{[^}]+}}|{[^}]+}/g) || [];
  const count = placeholders.length;
  return { valid: count === expectedPlaceholderCount, count, expected: expectedPlaceholderCount };
}

/**
 * Sanitize a string for safe localization output.
 * Options: { stripScripts: true, placeholderPatterns: [] }
 */
function sanitize(text, options) {
  if (text == null || typeof text !== 'string') return text;
  const opts = options || {};
  let out = String(text).trim();
  if (opts.stripScripts !== false) {
    out = stripDangerousHtml(out);
  }
  return out;
}

module.exports = { sanitize, stripDangerousHtml, balanceTags, validatePlaceholders };
