/**
 * Protect formatting during translation: newlines, tabs, HTML tags, markdown.
 * Replace with tokens, translate, restore so formatting is never broken.
 */
function protect(text) {
  const tokens = [];
  let result = String(text);
  let idx = 0;
  const makeToken = (value) => {
    const token = `\u0001FMT${idx++}\u0001`;
    tokens.push({ token, value });
    return token;
  };
  // Literal newlines and tabs first
  result = result.replace(/\n/g, () => makeToken('\n'));
  result = result.replace(/\r/g, () => makeToken('\r'));
  result = result.replace(/\t/g, () => makeToken('\t'));
  // Escaped sequences \n \t \r in source
  result = result.replace(/\\n/g, () => makeToken('\\n'));
  result = result.replace(/\\t/g, () => makeToken('\\t'));
  result = result.replace(/\\r/g, () => makeToken('\\r'));
  // HTML tags
  result = result.replace(/<[^>]+>/g, (match) => makeToken(match));
  // Markdown **bold** __bold__
  result = result.replace(/\*\*[^*]+\*\*/g, (match) => makeToken(match));
  result = result.replace(/__[^_]+__/g, (match) => makeToken(match));
  return { protected: result, tokens };
}

function restore(translatedText, tokens) {
  let result = translatedText;
  for (const { token, value } of tokens) {
    result = result.split(token).join(value);
  }
  return result;
}

module.exports = { protect, restore };
