/**
 * Verify translation output before writing: identical to source, empty, broken placeholders.
 * On suspicious output: retry or mark for manual review.
 */
function countPlaceholders(str, patterns) {
  if (typeof str !== 'string') return 0;
  if (patterns && patterns.length) {
    let n = 0;
    for (const p of patterns) {
      const re = new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '%'), 'g');
      const m = str.match(re);
      if (m) n += m.length;
    }
    return n;
  }
  return (str.match(/%[sdioxXf]|%\d+\$[sdioxXf]|\{[^}]+\}|\$\{[^}]+\}/g) || []).length;
}

/**
 * @param {string} source - Original text
 * @param {string} translated - Translation result
 * @param {string[]} [placeholderPatterns] - Optional patterns for placeholder count
 * @returns {{ valid: boolean, reason?: string }}
 */
function validate(source, translated, placeholderPatterns) {
  if (translated == null || typeof translated !== 'string') {
    return { valid: false, reason: 'empty_translation' };
  }
  const t = translated.trim();
  if (t === '') {
    return { valid: false, reason: 'empty_translation' };
  }
  const s = (source || '').trim();
  if (s && t.toLowerCase() === s.toLowerCase()) {
    return { valid: false, reason: 'identical_to_source' };
  }
  const srcPh = countPlaceholders(s, placeholderPatterns);
  const transPh = countPlaceholders(t, placeholderPatterns);
  if (srcPh !== transPh) {
    return { valid: false, reason: 'broken_placeholders', sourceCount: srcPh, translationCount: transPh };
  }
  return { valid: true };
}

module.exports = { validate, countPlaceholders };
