/**
 * ICU message format: extract text portions for translation without breaking syntax.
 * Example: {count, plural, one {1 message} other {# messages}}
 * We extract "1 message" and "# messages", translate them, then reassemble.
 */
function extractIcuTextSegments(text) {
  const segments = [];
  let result = text;
  let idx = 0;
  // Match ICU plural/select inner text: { variable, plural, one { ... } other { ... } }
  const icuBlockRe = /\{[^,]+,\s*(?:plural|select)[^}]*\{[^}]*\}(?:\s*[a-z]+\s*\{[^}]*\})*\s*\}/g;
  const innerBracesRe = /\{\s*([^}]+)\s*\}/g;
  const placeholders = [];
  result = result.replace(icuBlockRe, (fullMatch) => {
    const placeholder = `\u0002ICU${idx++}\u0002`;
    placeholders.push({ placeholder, full: fullMatch });
    return placeholder;
  });
  for (const p of placeholders) {
    const parts = [];
    const inner = p.full.replace(/\{[^,]+,\s*(?:plural|select)\s*,?\s*/i, '').replace(/\}\s*$/, '');
    const branchRe = /(?:^\s*|\s)(one|other|zero|two|few|many|[a-z]+)\s*\{/gi;
    let lastIndex = 0;
    let m;
    const branchNames = [];
    while ((m = branchRe.exec(inner)) !== null) {
      branchNames.push({ name: m[1], start: m.index + m[0].length });
    }
    for (let i = 0; i < branchNames.length; i++) {
      const start = branchNames[i].start;
      const end = i + 1 < branchNames.length ? inner.lastIndexOf('}', branchNames[i + 1].start) : inner.length;
      let content = inner.slice(start, end).replace(/\}\s*$/, '').trim();
      if (content) parts.push({ branch: branchNames[i].name, text: content });
    }
    segments.push({ placeholder: p.placeholder, full: p.full, parts });
  }
  return { text: result, segments };
}

function reassembleIcu(translatedText, segments) {
  let result = translatedText;
  for (const seg of segments) {
    let newFull = seg.full;
    for (const part of seg.parts) {
      if (part.translated != null) {
        newFull = newFull.replace(part.text, part.translated);
      }
    }
    result = result.split(seg.placeholder).join(newFull);
  }
  return result;
}

module.exports = { extractIcuTextSegments, reassembleIcu };
