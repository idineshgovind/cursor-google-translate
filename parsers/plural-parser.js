/**
 * Parse and handle Android plural entries from strings.xml.
 * <plurals name="key"><item quantity="one">...</item><item quantity="other">...</item></plurals>
 * Extracts each quantity's string for translation and can rebuild the block.
 */
const { parseXmlContent, encodeXml } = require('./xml-parser.js');

function extractPluralsFromXml(content) {
  const { plurals } = parseXmlContent(content);
  return plurals;
}

function pluralKeysToFlat(plurals) {
  const flat = {};
  for (const [name, items] of Object.entries(plurals || {})) {
    for (const [qty, value] of Object.entries(items)) {
      flat[`${name}::${qty}`] = value;
    }
  }
  return flat;
}

function flatToPluralKeys(flat) {
  const plurals = {};
  for (const [key, value] of Object.entries(flat)) {
    const idx = key.indexOf('::');
    if (idx === -1) continue;
    const name = key.slice(0, idx);
    const qty = key.slice(idx + 2);
    if (!plurals[name]) plurals[name] = {};
    plurals[name][qty] = value;
  }
  return plurals;
}

function buildPluralsXml(plurals) {
  const lines = [];
  for (const [name, items] of Object.entries(plurals || {})) {
    lines.push(`  <plurals name="${name}">`);
    for (const [qty, value] of Object.entries(items)) {
      lines.push(`    <item quantity="${qty}">${encodeXml(value)}</item>`);
    }
    lines.push('  </plurals>');
  }
  return lines.join('\n');
}

module.exports = { extractPluralsFromXml, pluralKeysToFlat, flatToPluralKeys, buildPluralsXml };
