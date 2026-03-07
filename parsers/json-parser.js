/**
 * Parse JSON localization files (locales/en.json, i18n.json, etc.).
 * Extracts flat or nested keys and returns a flat key-value map.
 * Preserves structure for nested writes if needed.
 */
const fs = require('fs');
const path = require('path');

function parseJsonFile(filePath) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  let content;
  try {
    content = fs.readFileSync(abs, 'utf8');
  } catch (e) {
    return { keys: {}, raw: {} };
  }
  return parseJsonContent(content);
}

function parseJsonContent(content) {
  let data;
  try {
    data = JSON.parse(content);
  } catch (e) {
    return { keys: {}, raw: {} };
  }
  const keys = flattenObject(data, '');
  return { keys, raw: data };
}

function flattenObject(obj, prefix) {
  const result = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? prefix + '.' + k : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v) && typeof v !== 'string') {
      Object.assign(result, flattenObject(v, key));
    } else {
      result[key] = typeof v === 'string' ? v : (v != null ? String(v) : '');
    }
  }
  return result;
}

function unflattenObject(flat) {
  const result = {};
  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split('.');
    let current = result;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (!current[p]) current[p] = {};
      current = current[p];
    }
    current[parts[parts.length - 1]] = value;
  }
  return result;
}

function buildJson(keys, pretty = true) {
  const obj = unflattenObject(keys);
  return JSON.stringify(obj, null, pretty ? 2 : 0);
}

module.exports = { parseJsonFile, parseJsonContent, flattenObject, unflattenObject, buildJson };
