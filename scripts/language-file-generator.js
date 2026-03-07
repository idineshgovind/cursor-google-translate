#!/usr/bin/env node
/**
 * Generate a new target language file from the base file structure.
 * If values-ta/strings.xml does not exist, create it from values/strings.xml and translate keys.
 * Supports Android (XML), Web (JSON), iOS (.strings).
 *
 * Usage: node scripts/language-file-generator.js <baseFilePath> <targetLang> [rootDir]
 * Output: writes the new file and returns the path, or outputs path to stdout for dry-run.
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));
const translateWithContext = require(path.join(__dirname, 'translate-with-context.js'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));

function detectFileType(filePath) {
  const lower = filePath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml') || lower.includes('/values')) return 'android';
  if (lower.endsWith('.strings')) return 'ios';
  if (lower.endsWith('.json')) return 'json';
  return null;
}

function getTargetPath(baseFilePath, baseLang, targetLang, rootDir) {
  const root = path.resolve(rootDir || process.cwd());
  const base = path.resolve(root, baseFilePath);
  const baseDir = path.dirname(base);
  const baseName = path.basename(base);
  const lower = baseFilePath.toLowerCase().replace(/\\/g, '/');
  if (lower.includes('/values/') || lower.includes('/values-' + baseLang + '/')) {
    const newDir = path.join(path.dirname(baseDir), 'values-' + targetLang);
    return path.relative(root, path.join(newDir, baseName));
  }
  if (lower.includes('.lproj')) {
    const newDir = path.join(path.dirname(baseDir), targetLang + '.lproj');
    return path.relative(root, path.join(newDir, baseName));
  }
  if (lower.includes('locales') || lower.includes('locale') || lower.includes('lang')) {
    return baseFilePath.replace(new RegExp('\\/' + baseLang + '\\.json$', 'i'), '/' + targetLang + '.json');
  }
  return baseFilePath.replace(new RegExp(baseLang + '\\.(json|po|properties)$', 'i'), targetLang + '.$1');
}

async function translateValue(text, targetLang, placeholderPatterns, context) {
  return translateWithContext(text, targetLang, context || '', {
    placeholderPatterns: placeholderPatterns || []
  });
}

async function generateAndroidTarget(baseFilePath, targetLang, rootDir, dryRun) {
  const root = path.resolve(rootDir || process.cwd());
  const fullPath = path.isAbsolute(baseFilePath) ? baseFilePath : path.join(root, baseFilePath);
  const parsed = xmlParser.parseXmlFile(fullPath);
  const config = configLoader.loadConfig(root);
  const newKeys = {};
  const newPlurals = {};
  const comments = parsed.comments || {};
  for (const [k, v] of Object.entries(parsed.keys)) {
    if (configLoader.shouldIgnoreKey(k, config.ignoreKeys) || configLoader.isLockedKey(k, config.lockedKeys)) { newKeys[k] = v; continue; }
    newKeys[k] = await translateValue(v, targetLang, config.placeholderPatterns, comments[k]);
  }
  for (const [name, items] of Object.entries(parsed.plurals || {})) {
    if (configLoader.shouldIgnoreKey(name, config.ignoreKeys) || configLoader.isLockedKey(name, config.lockedKeys)) { newPlurals[name] = items; continue; }
    newPlurals[name] = {};
    const comment = comments[name];
    for (const [qty, val] of Object.entries(items)) {
      newPlurals[name][qty] = await translateValue(val, targetLang, config.placeholderPatterns, comment);
    }
  }
  const content = xmlParser.buildXml(newKeys, newPlurals, comments);
  const targetPath = getTargetPath(baseFilePath, config.sourceLanguage, targetLang, root);
  const targetFull = path.isAbsolute(targetPath) ? targetPath : path.join(root, targetPath);
  if (!dryRun) {
    fs.mkdirSync(path.dirname(targetFull), { recursive: true });
    fs.writeFileSync(targetFull, content, 'utf8');
  }
  return targetPath;
}

async function generateJsonTarget(baseFilePath, targetLang, rootDir, dryRun) {
  const root = path.resolve(rootDir || process.cwd());
  const fullPath = path.isAbsolute(baseFilePath) ? baseFilePath : path.join(root, baseFilePath);
  const { keys } = jsonParser.parseJsonFile(fullPath);
  const config = configLoader.loadConfig(root);
  const newKeys = {};
  for (const [k, v] of Object.entries(keys)) {
    if (configLoader.shouldIgnoreKey(k, config.ignoreKeys) || configLoader.isLockedKey(k, config.lockedKeys)) { newKeys[k] = v; continue; }
    newKeys[k] = await translateValue(v, targetLang, config.placeholderPatterns);
  }
  const content = jsonParser.buildJson(newKeys);
  const targetPath = getTargetPath(baseFilePath, config.sourceLanguage, targetLang, root);
  const targetFull = path.join(root, targetPath);
  if (!dryRun) {
    fs.mkdirSync(path.dirname(targetFull), { recursive: true });
    fs.writeFileSync(targetFull, content, 'utf8');
  }
  return targetPath;
}

async function generateIosTarget(baseFilePath, targetLang, rootDir, dryRun) {
  const root = path.resolve(rootDir || process.cwd());
  const fullPath = path.isAbsolute(baseFilePath) ? baseFilePath : path.join(root, baseFilePath);
  const parsed = iosParser.parseStringsFile(fullPath);
  const { keys } = parsed;
  const config = configLoader.loadConfig(root);
  const comments = parsed.comments || {};
  const newKeys = {};
  for (const [k, v] of Object.entries(keys)) {
    if (configLoader.shouldIgnoreKey(k, config.ignoreKeys) || configLoader.isLockedKey(k, config.lockedKeys)) { newKeys[k] = v; continue; }
    newKeys[k] = await translateValue(v, targetLang, config.placeholderPatterns, comments[k]);
  }
  const content = iosParser.buildStrings(newKeys, comments);
  const targetPath = getTargetPath(baseFilePath, config.sourceLanguage, targetLang, root);
  const targetFull = path.join(root, targetPath);
  if (!dryRun) {
    fs.mkdirSync(path.dirname(targetFull), { recursive: true });
    fs.writeFileSync(targetFull, content, 'utf8');
  }
  return targetPath;
}

async function generate(baseFilePath, targetLang, rootDir, dryRun) {
  const root = path.resolve(rootDir || process.cwd());
  const fullPath = path.join(root, baseFilePath);
  const type = detectFileType(baseFilePath);
  if (type === 'android') return generateAndroidTarget(baseFilePath, targetLang, root, dryRun);
  if (type === 'json') return generateJsonTarget(baseFilePath, targetLang, root, dryRun);
  if (type === 'ios') return generateIosTarget(baseFilePath, targetLang, root, dryRun);
  throw new Error('Unsupported file type for: ' + baseFilePath);
}

module.exports = { generate, getTargetPath, detectFileType };

if (require.main === module) {
  const baseFile = process.argv[2];
  const targetLang = process.argv[3];
  const rootDir = process.argv[4];
  const dryRun = process.argv[5] === '--dry-run';
  if (!baseFile || !targetLang) {
    process.stderr.write('Usage: node language-file-generator.js <baseFilePath> <targetLang> [rootDir] [--dry-run]\n');
    process.exit(1);
  }
  generate(baseFile, targetLang, rootDir, dryRun)
    .then((outPath) => {
      process.stdout.write(outPath);
    })
    .catch((err) => {
      process.stderr.write(err.message || String(err));
      process.exit(1);
    });
}
