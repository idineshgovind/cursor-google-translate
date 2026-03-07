#!/usr/bin/env node
/**
 * Generate localization coverage report: key counts, missing, coverage %.
 * Output: JSON report.
 *
 * Usage: node scripts/translation-coverage.js [rootDir]
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const pluginRoot = path.resolve(__dirname, '..');
const rootDir = path.resolve(process.argv[2] || process.cwd());
const xmlParser = require(path.join(pluginRoot, 'parsers', 'xml-parser.js'));
const jsonParser = require(path.join(pluginRoot, 'parsers', 'json-parser.js'));
const iosParser = require(path.join(pluginRoot, 'parsers', 'ios-strings-parser.js'));
const missingKeyDetector = require(path.join(__dirname, 'missing-key-detector.js'));

function runScript(scriptName, scriptArgs) {
  const r = spawnSync(process.execPath, [path.join(__dirname, scriptName), ...scriptArgs], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024
  });
  return r.stdout ? r.stdout.trim() : '';
}

function getBaseLanguage() {
  const out = runScript('project-language-detector.js', [rootDir]);
  try {
    return JSON.parse(out || '{}');
  } catch (e) {
    return { baseLanguage: 'en', baseFile: '' };
  }
}

function getLocalizationFiles() {
  const out = runScript('localization-scanner.js', [rootDir]);
  try {
    return JSON.parse(out || '[]');
  } catch (e) {
    return [];
  }
}

function parseFile(filePath) {
  const full = path.join(rootDir, filePath);
  if (!fs.existsSync(full)) return { keys: {} };
  const lower = filePath.toLowerCase().replace(/\\/g, '/');
  if (lower.endsWith('strings.xml')) {
    const p = xmlParser.parseXmlFile(full);
    return { keys: { ...p.keys, ...Object.keys(p.plurals || {}).reduce((acc, k) => ({ ...acc, [k]: '(plurals)' }), {}) } };
  }
  if (lower.endsWith('.json')) {
    const { keys } = jsonParser.parseJsonFile(full);
    return { keys };
  }
  if (lower.endsWith('.strings')) {
    const { keys } = iosParser.parseStringsFile(full);
    return { keys };
  }
  return { keys: {} };
}

function inferLangFromPath(filePath) {
  const n = filePath.replace(/\\/g, '/');
  const valuesMatch = n.match(/\/values-([a-z]{2}(-[a-z]{2})?)\//i);
  if (valuesMatch) return valuesMatch[1].toLowerCase();
  const localeMatch = n.match(/\/([a-z]{2}(-[a-z]{2})?)\.(json|po|properties)$/i);
  if (localeMatch) return localeMatch[1].toLowerCase();
  const lprojMatch = n.match(/\/([a-z]{2}(-[a-z]{2})?)\.lproj\//i);
  if (lprojMatch) return lprojMatch[1].toLowerCase();
  if (n.includes('/values/')) return 'en';
  return null;
}

function run() {
  const langMetaPath = path.join(pluginRoot, 'config', 'languages.json');
  let langNames = {};
  try {
    langNames = JSON.parse(fs.readFileSync(langMetaPath, 'utf8'));
  } catch (e) {}
  const files = getLocalizationFiles();
  const { baseLanguage, baseFile } = getBaseLanguage();
  const baseParsed = parseFile(baseFile);
  const baseCount = Object.keys(baseParsed.keys).length;
  const report = {
    baseLanguage,
    baseFile,
    baseKeys: baseCount,
    languages: [],
    summary: []
  };
  const baseKeysObj = baseParsed.keys;
  for (const file of files) {
    const lang = inferLangFromPath(file);
    if (!lang || file === baseFile) continue;
    const parsed = parseFile(file);
    const total = Object.keys(parsed.keys).length;
    const missing = missingKeyDetector.getMissingKeys(baseKeysObj, parsed.keys);
    const translated = baseCount - missing.length;
    const coverage = baseCount > 0 ? Math.round((translated / baseCount) * 100) : 100;
    const name = langNames[lang] || lang;
    report.languages.push({
      language: lang,
      languageName: name,
      file,
      totalKeys: total,
      translated,
      missing: missing.length,
      missingKeys: missing,
      coverage: coverage + '%'
    });
    report.summary.push(`${name} (${lang}): ${translated} translated, ${missing.length} missing, Coverage: ${coverage}%`);
  }
  report.summaryText = `Languages analyzed: ${report.languages.length}\n${baseLanguage} keys: ${baseCount}\n` + report.summary.join('\n');

  const barLength = 10;
  report.visualCoverage = report.languages.map((l) => {
    const pct = parseInt(String(l.coverage).replace('%', ''), 10) || 0;
    const filled = Math.round((pct / 100) * barLength);
    const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);
    const name = (l.languageName || l.language).padEnd(10);
    return `${name} ${bar} ${pct}%`;
  });
  report.visualSummary = report.visualCoverage.join('\n');

  try {
    const qOut = spawnSync(process.execPath, [path.join(__dirname, 'translation-quality-checker.js'), rootDir], {
      cwd: rootDir,
      encoding: 'utf8',
      maxBuffer: 1024 * 1024
    });
    if (qOut.stdout) {
      const qReport = JSON.parse(qOut.stdout.trim());
      if (qReport.warnings && qReport.warnings.length) report.qualityWarnings = qReport.warnings;
    }
  } catch (e) {}
  try {
    const lang = report.languages[0] && report.languages[0].language;
    if (lang) {
      const cOut = spawnSync(process.execPath, [path.join(__dirname, 'confidence-analyzer.js'), rootDir, lang], {
        cwd: rootDir,
        encoding: 'utf8',
        maxBuffer: 1024 * 1024
      });
      if (cOut.stdout) {
        const cReport = JSON.parse(cOut.stdout.trim());
        if (cReport.scores && cReport.scores.length) report.confidenceScores = cReport.scores;
      }
    }
  } catch (e) {}
  try {
    const translationStats = require(path.join(__dirname, 'translation-stats.js'));
    const health = translationStats.loadFromFile(rootDir);
    if (health) report.translationHealth = health;
  } catch (e) {}

  process.stdout.write(JSON.stringify(report, null, 2));
}

run();
