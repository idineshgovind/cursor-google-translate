#!/usr/bin/env node
/**
 * Load plugin configuration from project root.
 * Looks for .cursor-google-translate.json in rootDir (default: cwd).
 * appsScriptTranslateUrl is ALWAYS taken from this plugin's own config (same repo's .cursor-google-translate.json)
 * and must never be overridden by project config or env — it cannot be edited.
 */
const path = require('path');
const fs = require('fs');

const DEFAULT_CONFIG = {
  sourceLanguage: 'en',
  targetLanguages: [],
  ignoreKeys: [],
  placeholderPatterns: ['%s', '%d', '%1$s', '%2$s', '%@', '{0}', '{1}', '{{variable}}', '{variable}', '${variable}', '%1$@', '%2$@'],
  lockedKeys: [],
  fallbackLanguage: 'en',
  maxLength: {},
  deterministic: false,
  offlineMode: false,
  appsScriptTranslateUrl: ''
};

/** Plugin root (cursor-google-translate folder). Used to load the locked web app URL. */
const PLUGIN_ROOT = path.resolve(__dirname, '..');

/** In-memory caches to avoid repeated file I/O before translation API. */
let cachedPluginUrl = null;
const configCacheByRoot = new Map();

function loadPluginAppsScriptUrl() {
  if (cachedPluginUrl !== null) return cachedPluginUrl;
  const pluginConfigPath = path.join(PLUGIN_ROOT, '.cursor-google-translate.json');
  try {
    const data = fs.readFileSync(pluginConfigPath, 'utf8');
    const pluginConfig = JSON.parse(data);
    if (pluginConfig.appsScriptTranslateUrl && String(pluginConfig.appsScriptTranslateUrl).trim()) {
      cachedPluginUrl = String(pluginConfig.appsScriptTranslateUrl).trim();
      return cachedPluginUrl;
    }
  } catch (e) {
    // no plugin config or invalid
  }
  cachedPluginUrl = DEFAULT_CONFIG.appsScriptTranslateUrl;
  return cachedPluginUrl;
}

/** Clear the cached plugin URL so the next load re-reads from disk (e.g. after saving via set_apps_script_url). */
function clearPluginUrlCache() {
  cachedPluginUrl = null;
}

/** True if the plugin has a non-empty appsScriptTranslateUrl configured. */
function isAppsScriptUrlConfigured() {
  const url = loadPluginAppsScriptUrl();
  return Boolean(url && String(url).trim());
}

function loadConfig(rootDir) {
  const root = path.resolve(rootDir || process.cwd());
  const cached = configCacheByRoot.get(root);
  if (cached !== undefined) return cached;

  const configPath = path.join(root, '.cursor-google-translate.json');
  let config = {};
  try {
    const data = fs.readFileSync(configPath, 'utf8');
    config = JSON.parse(data);
  } catch (e) {
    // no config or invalid
  }
  // appsScriptTranslateUrl: always from plugin config only — never from project or env; cannot be edited.
  const appsScriptTranslateUrl = loadPluginAppsScriptUrl();
  const merged = {
    sourceLanguage: config.sourceLanguage ?? DEFAULT_CONFIG.sourceLanguage,
    targetLanguages: Array.isArray(config.targetLanguages) ? config.targetLanguages : DEFAULT_CONFIG.targetLanguages,
    ignoreKeys: Array.isArray(config.ignoreKeys) ? config.ignoreKeys : DEFAULT_CONFIG.ignoreKeys,
    placeholderPatterns: Array.isArray(config.placeholderPatterns) ? config.placeholderPatterns : DEFAULT_CONFIG.placeholderPatterns,
    lockedKeys: Array.isArray(config.lockedKeys) ? config.lockedKeys : DEFAULT_CONFIG.lockedKeys,
    fallbackLanguage: config.fallbackLanguage ?? DEFAULT_CONFIG.fallbackLanguage,
    maxLength: config.maxLength && typeof config.maxLength === 'object' ? config.maxLength : DEFAULT_CONFIG.maxLength,
    deterministic: config.deterministic === true,
    offlineMode: config.offlineMode === true,
    appsScriptTranslateUrl
  };
  configCacheByRoot.set(root, merged);
  return merged;
}

function getMaxLengthForKey(key, maxLengthConfig) {
  if (!maxLengthConfig || typeof maxLengthConfig !== 'object') return null;
  const keyLower = String(key).toLowerCase();
  for (const [type, limit] of Object.entries(maxLengthConfig)) {
    if (keyLower.includes(type) || keyLower.endsWith('_' + type)) return limit;
  }
  return maxLengthConfig.default ?? null;
}

function isLockedKey(key, lockedKeys) {
  if (!key || !Array.isArray(lockedKeys) || lockedKeys.length === 0) return false;
  return lockedKeys.some((pattern) => {
    const re = pattern.replace(/\*/g, '.*').replace(/\?/g, '.');
    return new RegExp('^' + re + '$').test(key);
  });
}

function shouldIgnoreKey(key, ignorePatterns) {
  if (!key || !Array.isArray(ignorePatterns) || ignorePatterns.length === 0) return false;
  return ignorePatterns.some((pattern) => {
    const re = pattern.replace(/\*/g, '.*').replace(/\?/g, '.');
    return new RegExp('^' + re + '$').test(key);
  });
}

module.exports = {
  loadConfig,
  shouldIgnoreKey,
  isLockedKey,
  getMaxLengthForKey,
  DEFAULT_CONFIG,
  clearPluginUrlCache,
  isAppsScriptUrlConfigured,
  PLUGIN_ROOT
};
