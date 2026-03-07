/**
 * Parse Android strings.xml and similar XML localization files.
 * Extracts <string name="key">value</string> and returns { key: value }.
 * Preserves structure for writing back.
 */
const fs = require('fs');
const path = require('path');

function parseXmlFile(filePath) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  let content;
  try {
    content = fs.readFileSync(abs, 'utf8');
  } catch (e) {
    return { keys: {}, plurals: {}, raw: content || '' };
  }
  return parseXmlContent(content);
}

function parseXmlContent(content) {
  const keys = {};
  const plurals = {};
  const comments = {}; // key -> comment (e.g. "Button label")
  // <!-- comment --> immediately before <string name="key">
  const commentStringRegex = /<!--([\s\S]*?)-->\s*<string\s+name="([^"]+)"[^>]*>/gi;
  let m;
  while ((m = commentStringRegex.exec(content)) !== null) {
    comments[m[2]] = m[1].trim();
  }
  // <string name="key">value</string>
  const stringRegex = /<string\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/string>/gi;
  while ((m = stringRegex.exec(content)) !== null) {
    keys[m[1]] = decodeXml(m[2].trim());
  }
  // <!-- comment --> before <plurals name="key">
  const commentPluralsRegex = /<!--([\s\S]*?)-->\s*<plurals\s+name="([^"]+)"[^>]*>/gi;
  while ((m = commentPluralsRegex.exec(content)) !== null) {
    comments[m[2]] = m[1].trim();
  }
  // <plurals name="key">...</plurals>
  const pluralsBlockRegex = /<plurals\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/plurals>/gi;
  while ((m = pluralsBlockRegex.exec(content)) !== null) {
    const items = {};
    const itemRegex = /<item\s+quantity="([^"]+)"[^>]*>([\s\S]*?)<\/item>/gi;
    let im;
    while ((im = itemRegex.exec(m[2])) !== null) {
      items[im[1]] = decodeXml(im[2].trim());
    }
    plurals[m[1]] = items;
  }
  return { keys, plurals, comments, raw: content };
}

function decodeXml(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"');
}

function encodeXml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildXml(keys, plurals, comments) {
  const lines = ['<?xml version="1.0" encoding="utf-8"?>', '<resources>'];
  const commentMap = comments || {};
  for (const [name, value] of Object.entries(keys || {})) {
    if (commentMap[name]) lines.push(`  <!-- ${commentMap[name]} -->`);
    lines.push(`  <string name="${name}">${encodeXml(value)}</string>`);
  }
  for (const [name, items] of Object.entries(plurals || {})) {
    if (commentMap[name]) lines.push(`  <!-- ${commentMap[name]} -->`);
    lines.push(`  <plurals name="${name}">`);
    for (const [qty, value] of Object.entries(items)) {
      lines.push(`    <item quantity="${qty}">${encodeXml(value)}</item>`);
    }
    lines.push('  </plurals>');
  }
  lines.push('</resources>');
  return lines.join('\n');
}

module.exports = { parseXmlFile, parseXmlContent, buildXml, decodeXml, encodeXml };
