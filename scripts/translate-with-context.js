/**
 * Context-aware, format-safe translation with glossary, semantic memory, project memory, and retry.
 * Options: { placeholderPatterns, skipMemory, skipSemanticMemory, immediate, rootDir }
 * immediate: true = skip glossary and memory lookups, start translation API immediately.
 * skipSemanticMemory: skip O(n) similar-string scan for faster batch translation.
 */
const path = require('path');
const providers = require(path.join(__dirname, '..', 'providers', 'index.js'));
const memory = require(path.join(__dirname, 'translation-memory.js'));
const glossaryLoader = require(path.join(__dirname, 'glossary-loader.js'));
const semanticMemory = require(path.join(__dirname, 'semantic-memory.js'));
const placeholderProtector = require(path.join(__dirname, 'placeholder-protector.js'));
const formatProtector = require(path.join(__dirname, 'format-protector.js'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));
const retryManager = require(path.join(__dirname, 'retry-manager.js'));
const translationValidator = require(path.join(__dirname, 'translation-validator.js'));
const translationStats = require(path.join(__dirname, 'translation-stats.js'));

async function translateWithRetry(text, opts) {
  const rootDir = opts.rootDir || process.cwd();
  const config = opts.config || configLoader.loadConfig(rootDir);
  const from = config.sourceLanguage || 'auto';
  const to = opts.to || 'en';
  const provider = providers.getProvider();

  const apiOpts = { from, to };
  if (config.appsScriptTranslateUrl) {
    apiOpts.appsScriptUrl = config.appsScriptTranslateUrl;
  }
  const result = await retryManager.withRetry(() => provider.translate(text, apiOpts));
  if (result.success) return result.value;
  translationStats.recordFailed();
  throw result.error;
}

async function translateWithContext(text, targetLang, context, options) {
  const opts = options || {};
  const placeholderPatterns = opts.placeholderPatterns || [];
  const skipMemory = opts.skipMemory === true;
  const skipSemanticMemory = opts.skipSemanticMemory === true;
  const immediate = opts.immediate === true; // skip glossary/memory; start translation API immediately
  const rootDir = opts.rootDir || process.cwd();
  const rawText = String(text).trim();
  if (!rawText) return '';

  const config = configLoader.loadConfig(rootDir);
  const offlineMode = config.offlineMode === true;

  if (!immediate) {
    const glossary = glossaryLoader.loadGlossary(rootDir);
    const fromGlossary = glossaryLoader.getGlossaryTranslation(glossary, rawText, targetLang);
    if (fromGlossary != null) {
      translationStats.recordMemoryHit();
      return fromGlossary;
    }

    if (!skipMemory) {
      const fromMemory = memory.get(rawText, targetLang);
      if (fromMemory != null) {
        translationStats.recordMemoryHit();
        return fromMemory;
      }
      if (!skipSemanticMemory) {
        const fromSemantic = semanticMemory.getSimilarTranslation(rawText, targetLang);
        if (fromSemantic != null) {
          translationStats.recordMemoryHit();
          return fromSemantic;
        }
      }
    }
  }

  if (offlineMode) {
    translationStats.recordSkippedOffline();
    return rawText;
  }

  const fmt = formatProtector.protect(rawText);
  const ph = placeholderProtector.protect(fmt.protected, placeholderPatterns);
  let toTranslate = ph.protected;
  if (context && String(context).trim()) {
    toTranslate = `Context: ${String(context).trim()}\n${toTranslate}`;
  }

  let result;
  try {
    result = await translateWithRetry(toTranslate, {
      from: config.sourceLanguage || 'auto',
      to: targetLang,
      rootDir,
      config
    });
  } catch (err) {
    translationStats.recordFailed();
    throw err;
  }

  translationStats.recordApiCall();
  let translated = result.text;
  if (context && translated && translated.includes('\n')) {
    translated = translated.replace(/^[^\n]*\n/, '').trim();
  }
  translated = placeholderProtector.restore(translated || '', ph.tokens);
  translated = formatProtector.restore(translated, fmt.tokens);

  const validation = translationValidator.validate(rawText, translated, placeholderPatterns);
  if (!validation.valid) {
    translationStats.recordFailed();
    return rawText;
  }

  memory.set(rawText, targetLang, translated);
  return translated;
}

module.exports = { translateWithContext, translateWithRetry };
