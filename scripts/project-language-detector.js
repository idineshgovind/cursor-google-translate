#!/usr/bin/env node
/**
 * Detect the base (source) language file for a project.
 * Outputs JSON: { "baseLanguage": "en", "baseFile": "path/to/file" }
 *
 * Usage: node scripts/project-language-detector.js [rootDir]
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const root = path.resolve(process.argv[2] || process.cwd());
const pluginRoot = path.resolve(__dirname, '..');
const scannerPath = path.join(pluginRoot, 'scripts', 'localization-scanner.js');

function getLocalizationFiles() {
  const r = spawnSync(process.execPath, [scannerPath, root], { encoding: 'utf8', maxBuffer: 1024 * 1024 });
  if (r.error || r.status !== 0) return [];
  try {
    return JSON.parse(r.stdout || '[]');
  } catch (e) {
    return [];
  }
}

function detectBase() {
  const files = getLocalizationFiles();
  // Android: values/strings.xml (no locale suffix) is base
  const androidBase = files.find((f) => /\/values\/strings\.xml$/i.test(f.replace(/\\/g, '/')));
  if (androidBase) {
    return { baseLanguage: 'en', baseFile: androidBase };
  }
  // Android: first values-xx (often values-en)
  const androidEn = files.find((f) => /\/values-en\/strings\.xml$/i.test(f.replace(/\\/g, '/')));
  if (androidEn) return { baseLanguage: 'en', baseFile: androidEn };

  // Web: locales/en.json or en.json or lang/en.json
  const webEn = files.find((f) => {
    const n = f.replace(/\\/g, '/');
    return /\/locales\/en\.json$/i.test(n) || /\/locale\/en\.json$/i.test(n) || /\/lang\/en\.json$/i.test(n) || /\/en\.json$/i.test(n);
  });
  if (webEn) return { baseLanguage: 'en', baseFile: webEn };

  // iOS: en.lproj/Localizable.strings
  const iosEn = files.find((f) => /\/en\.lproj\/.*\.strings$/i.test(f.replace(/\\/g, '/')));
  if (iosEn) return { baseLanguage: 'en', baseFile: iosEn };

  // Generic: en.po, en.json, messages_en.json
  const genericEn = files.find((f) => {
    const lower = path.basename(f).toLowerCase();
    return lower === 'en.json' || lower === 'en.po' || lower.startsWith('messages_en') || lower === 'en.properties';
  });
  if (genericEn) return { baseLanguage: 'en', baseFile: genericEn };

  // Fallback: first file that looks like a default (values/strings, first locale dir, etc.)
  const first = files[0];
  if (first) {
    const lang = inferLanguageFromPath(first);
    return { baseLanguage: lang || 'en', baseFile: first };
  }
  return { baseLanguage: 'en', baseFile: '' };
}

function inferLanguageFromPath(filePath) {
  const n = filePath.replace(/\\/g, '/');
  const valuesMatch = n.match(/\/values-([a-z]{2}(-[a-z]{2})?)\//i);
  if (valuesMatch) return valuesMatch[1].toLowerCase();
  const localeMatch = n.match(/\/([a-z]{2}(-[a-z]{2})?)\.(json|po|properties)$/i);
  if (localeMatch) return localeMatch[1].toLowerCase();
  const lprojMatch = n.match(/\/([a-z]{2}(-[a-z]{2})?)\.lproj\//i);
  if (lprojMatch) return lprojMatch[1].toLowerCase();
  return null;
}

const result = detectBase();
process.stdout.write(JSON.stringify(result));
