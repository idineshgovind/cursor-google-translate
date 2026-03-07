/**
 * Semantic translation memory: reuse translation for similar strings.
 * Normalize (lowercase, trim, collapse spaces) and check memory for exact or contained match.
 */
const path = require('path');
const memory = require(path.join(__dirname, 'translation-memory.js'));

function normalize(s) {
  return String(s).toLowerCase().trim().replace(/\s+/g, ' ');
}

function getSimilarTranslation(text, targetLang) {
  const raw = String(text).trim();
  const fromExact = memory.get(raw, targetLang);
  if (fromExact != null) return fromExact;
  const data = memory.load();
  const norm = normalize(raw);
  const lang = String(targetLang).toLowerCase();
  let best = null;
  let bestLen = 0;
  for (const [source, langs] of Object.entries(data)) {
    const translated = langs[lang];
    if (typeof translated !== 'string') continue;
    const srcNorm = normalize(source);
    if (srcNorm === norm) return translated;
    if (norm.length >= 3 && srcNorm.length >= 3 && (norm.includes(srcNorm) || srcNorm.includes(norm))) {
      const len = Math.min(norm.length, srcNorm.length);
      if (len > bestLen) {
        bestLen = len;
        best = translated;
      }
    }
  }
  return best;
}

module.exports = { getSimilarTranslation, normalize };
