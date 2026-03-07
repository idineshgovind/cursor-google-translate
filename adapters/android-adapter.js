/**
 * Android: values/strings.xml, values-xx/strings.xml. Uses parsers/xml-parser.
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));

function detect(rootDir) {
  const root = path.resolve(rootDir);
  function walk(dir, depth) {
    if (depth > 6) return false;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      return false;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === '.git') continue;
        if (e.name === 'values' || e.name.startsWith('values-')) {
          const hasXml = fs.readdirSync(full).some((n) => n.toLowerCase() === 'strings.xml');
          if (hasXml) return true;
        }
        if (walk(full, depth + 1)) return true;
      }
    }
    return false;
  }
  return walk(root, 0);
}

function getLocaleFiles(rootDir) {
  const root = path.resolve(rootDir);
  const results = [];
  function walk(dir, depth) {
    if (depth > 6) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === '.git') continue;
        if ((e.name === 'values' || e.name.startsWith('values-')) && fs.readdirSync(full).some((n) => n.toLowerCase() === 'strings.xml')) {
          results.push(path.join(rel, 'strings.xml'));
        } else {
          walk(full, depth + 1);
        }
      }
    }
  }
  walk(root, 0);
  return results.sort();
}

function readFile(rootDir, relPath) {
  const full = path.join(path.resolve(rootDir), relPath);
  return xmlParser.parseXmlFile(full);
}

function writeFile(rootDir, relPath, data) {
  const full = path.join(path.resolve(rootDir), relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, xmlParser.buildXml(data.keys || {}, data.plurals || {}, data.comments || {}), 'utf8');
}

module.exports = { name: 'android', framework: 'android', detect, getLocaleFiles, readFile, writeFile };
