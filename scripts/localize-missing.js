#!/usr/bin/env node
/**
 * Full localization workflow: scan, detect base, detect missing keys, translate, write.
 * Supports --dry-run and multiple target languages.
 *
 * Usage:
 *   node scripts/localize-missing.js [rootDir] [--dry-run] [ta] [fr] [ja] [de]
 *   If no languages given, uses config.targetLanguages.
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : process.cwd());
const args = process.argv.slice(2).filter((a) => a && a !== '--dry-run' && a !== '--ci' && !a.startsWith('--'));
const dryRun = process.argv.includes('--dry-run');
const ciMode = process.argv.includes('--ci');
const targetLangs = args.filter((a) => !path.isAbsolute(a) && a.length <= 6 && /^[a-z-]+$/i.test(a));

const configLoader = require(path.join(__dirname, 'config-loader.js'));
const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));
const missingKeyDetector = require(path.join(__dirname, 'missing-key-detector.js'));
const translateWithContext = require(path.join(__dirname, 'translate-with-context.js'));
const placeholderProtector = require(path.join(__dirname, 'placeholder-protector.js'));
const translationSanitizer = require(path.join(__dirname, 'translation-sanitizer.js'));
const translationLock = require(path.join(__dirname, 'translation-lock.js'));
const translationStats = require(path.join(__dirname, 'translation-stats.js'));

function runScript(scriptName, scriptArgs) {
  const r = spawnSync(process.execPath, [path.join(__dirname, scriptName), ...scriptArgs], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024
  });
  if (r.error) return null;
  return r.stdout ? r.stdout.trim() : '';
}

function getLocalizationFiles() {
  const out = runScript('localization-scanner.js', [rootDir]);
  try {
    return JSON.parse(out || '[]');
  } catch (e) {
    return [];
  }
}

function getBaseLanguage() {
  const out = runScript('project-language-detector.js', [rootDir]);
  try {
    return JSON.parse(out || '{}');
  } catch (e) {
    return { baseLanguage: 'en', baseFile: '' };
  }
}

function parseFile(filePath) {
  const full = path.join(rootDir, filePath);
  if (!fs.existsSync(full)) return { keys: {}, plurals: {}, comments: {} };
  const lower = filePath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) {
    const p = xmlParser.parseXmlFile(full);
    return { keys: p.keys, plurals: p.plurals, comments: p.comments || {} };
  }
  if (lower.endsWith('.json')) {
    const { keys } = jsonParser.parseJsonFile(full);
    return { keys, plurals: {}, comments: {} };
  }
  if (lower.endsWith('.strings')) {
    const p = iosParser.parseStringsFile(full);
    return { keys: p.keys, plurals: {}, comments: p.comments || {} };
  }
  return { keys: {}, plurals: {}, comments: {} };
}

function getTargetFilePath(baseFile, baseLang, targetLang) {
  const base = baseFile.replace(/\\/g, '/');
  if (base.includes('/values/') || base.includes('/values-' + baseLang + '/')) {
    return base.replace(/\/values(-[^/]+)?\//, '/values-' + targetLang + '/');
  }
  if (base.includes('.lproj')) {
    return base.replace(new RegExp('\\/' + baseLang + '\\.lproj\\/'), '/' + targetLang + '.lproj/');
  }
  return base.replace(new RegExp('\\/' + baseLang + '\\.(json|po|properties)$', 'i'), '/' + targetLang + '.$1');
}

async function translateValue(text, targetLang, placeholderPatterns, context, rootDirForConfig) {
  return translateWithContext(text, targetLang, context || '', {
    placeholderPatterns: placeholderPatterns || [],
    rootDir: rootDirForConfig || rootDir
  });
}

async function fillMissingKeys(baseFile, targetFile, targetLang, config) {
  const baseParsed = parseFile(baseFile);
  const targetParsed = parseFile(targetFile);
  const baseKeys = { ...baseParsed.keys };
  const targetKeys = { ...targetParsed.keys };
  const missing = missingKeyDetector.getMissingKeysWithValues(baseKeys, targetKeys);
  const toTranslate = missing.filter((m) => !configLoader.shouldIgnoreKey(m.key, config.ignoreKeys));
  const results = {};
  await Promise.all(
    toTranslate.map(async (m) => {
      const translated = await translateValue(m.value, targetLang, config.placeholderPatterns, null, rootDir);
      results[m.key] = translated;
    })
  );
  return results;
}

function writeAndroidFile(filePath, keys, plurals, comments) {
  const full = path.join(rootDir, filePath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, xmlParser.buildXml(keys, plurals, comments || {}), 'utf8');
}

function writeJsonFile(filePath, keys) {
  const full = path.join(rootDir, filePath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, jsonParser.buildJson(keys), 'utf8');
}

function writeIosFile(filePath, keys, comments) {
  const full = path.join(rootDir, filePath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, iosParser.buildStrings(keys, comments || {}), 'utf8');
}

async function run() {
  const config = configLoader.loadConfig(rootDir);
  const languages = targetLangs.length ? targetLangs : config.targetLanguages;
  if (!languages.length) {
    process.stderr.write('No target languages. Set targetLanguages in .cursor-google-translate.json or pass as args.\n');
    process.exit(1);
  }
  const files = getLocalizationFiles();
  const conflicts = translationLock.detectConflictsInProject(rootDir, files);
  if (conflicts.length > 0 && !dryRun) {
    process.stderr.write('Merge conflicts detected in locale files. Resolve before running localization.\n');
    process.exit(1);
  }
  if (!dryRun && translationLock.isLocked(rootDir)) {
    process.stderr.write('Translation lock held. Another process may be running. Remove .translation-lock to force.\n');
    process.exit(1);
  }
  if (!dryRun) translationLock.acquireLock(rootDir);
  translationStats.reset();
  const output = { baseFile: null, baseLanguage: null, targetLanguages: languages, dryRun, ciMode, results: [], lockHeld: !dryRun };
  const { baseLanguage, baseFile } = getBaseLanguage();
  output.baseFile = baseFile;
  output.baseLanguage = baseLanguage;
  if (!baseFile || !files.includes(baseFile)) {
    if (!dryRun) translationLock.releaseLock(rootDir);
    process.stderr.write('Could not detect base language file.\n');
    process.exit(1);
  }

  async function processOneLanguage(targetLang) {
    const targetFile = getTargetFilePath(baseFile, baseLanguage, targetLang);
    const baseParsed = parseFile(baseFile);
    const targetParsed = parseFile(targetFile);
    const targetExists = fs.existsSync(path.join(rootDir, targetFile));
    const missing = missingKeyDetector.getMissingKeysWithValues(
      baseParsed.keys,
      targetParsed.keys
    ).filter((m) => !configLoader.shouldIgnoreKey(m.key, config.ignoreKeys) && !configLoader.isLockedKey(m.key, config.lockedKeys));
    if (missing.length === 0 && targetExists) {
      return { targetLang, targetFile, missing: 0, translated: 0, written: false };
    }
    translationStats.recordTotal(missing.length);
    const translated = {};
    const contextMap = baseParsed.comments || {};
    await Promise.all(
      missing.map(async (m) => {
        let value = await translateValue(m.value, targetLang, config.placeholderPatterns, contextMap[m.key], rootDir);
        value = translationSanitizer.sanitize(value, { stripScripts: true });
        translated[m.key] = value;
      })
    );
    const newKeys = { ...targetParsed.keys, ...translated };
    let newPlurals = targetParsed.plurals || {};
    const lower = targetFile.toLowerCase();
    if (lower.endsWith('strings.xml') && baseParsed.plurals && Object.keys(baseParsed.plurals).length > 0) {
      const basePlurals = baseParsed.plurals;
      const pluralEntries = [];
      for (const [name, items] of Object.entries(basePlurals)) {
        if (configLoader.shouldIgnoreKey(name, config.ignoreKeys) || configLoader.isLockedKey(name, config.lockedKeys)) {
          newPlurals[name] = newPlurals[name] || items;
          continue;
        }
        newPlurals[name] = newPlurals[name] || {};
        const comment = (baseParsed.comments || {})[name];
        for (const [qty, val] of Object.entries(items)) {
          if (newPlurals[name][qty]) continue;
          pluralEntries.push({ name, qty, val, comment });
        }
      }
      await Promise.all(
        pluralEntries.map(async ({ name, qty, val, comment }) => {
          const value = await translateValue(val, targetLang, config.placeholderPatterns, comment, rootDir);
          newPlurals[name][qty] = value;
        })
      );
    }
    const comments = { ...(targetParsed.comments || {}), ...(baseParsed.comments || {}) };
    if (!dryRun) {
      if (lower.endsWith('strings.xml')) writeAndroidFile(targetFile, newKeys, newPlurals, comments);
      else if (lower.endsWith('.json')) writeJsonFile(targetFile, newKeys);
      else if (lower.endsWith('.strings')) writeIosFile(targetFile, newKeys, comments);
    }
    return {
      targetLang,
      targetFile,
      missing: missing.length,
      translated: Object.keys(translated).length,
      written: !dryRun
    };
  }

  const results = await Promise.all(languages.map((targetLang) => processOneLanguage(targetLang)));
  output.results = results;
  output.translationHealth = translationStats.get();
  if (!dryRun) translationStats.saveToFile(rootDir);
  if (!dryRun) translationLock.releaseLock(rootDir);
  process.stdout.write(JSON.stringify(output, null, 2));
}

run().catch((err) => {
  if (!process.argv.includes('--dry-run')) {
    try { require(path.join(__dirname, 'translation-lock.js')).releaseLock(rootDir); } catch (e) {}
  }
  process.stderr.write(err.message || String(err));
  process.exit(1);
});
