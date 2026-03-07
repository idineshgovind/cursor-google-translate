/**
 * Protect placeholders during translation: replace with tokens, translate, restore.
 * Placeholders like %s, %d, %1$s, {username}, ${variable} must not be altered.
 */
const path = require('path');

const DEFAULT_PATTERNS = [
  /%[sdioxXf]/g,           // %s %d %i %o %x %X %f
  /%\d+\$[sdioxXf]/g,      // %1$s %2$d
  /%\d+\$@/g,              // %1$@ (iOS)
  /%@/g,                   // %@
  /\{[^}]+\}/g,            // {variable} {0} {1}
  /\{\{[^}]+\}\}/g,        // {{variable}}
  /\$\{[^}]+\}/g,          // ${variable}
  /<[^>]+>/g               // <xliff:g>, <a href="">
];

function buildRegexFromPatterns(patterns) {
  if (!Array.isArray(patterns) || patterns.length === 0) {
    return DEFAULT_PATTERNS;
  }
  return patterns.map((p) => {
    if (typeof p === 'string') {
      const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '.*');
      return new RegExp(escaped, 'g');
    }
    return p;
  });
}

function protect(text, placeholderPatterns) {
  const regexes = buildRegexFromPatterns(placeholderPatterns);
  const tokens = [];
  let result = text;
  let tokenIndex = 0;
  for (const re of regexes) {
    result = result.replace(re, (match) => {
      const token = `\u0000PLACEHOLDER${tokenIndex++}\u0000`;
      tokens.push({ token, value: match });
      return token;
    });
  }
  return { protected: result, tokens };
}

function restore(translatedText, tokens) {
  let result = translatedText;
  for (const { token, value } of tokens) {
    result = result.split(token).join(value);
  }
  return result;
}

module.exports = { protect, restore, buildRegexFromPatterns };
