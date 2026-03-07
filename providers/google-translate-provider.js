/**
 * Google Translate provider: wraps lib/translate-api. Send request, handle response, return translated text.
 * Pluggable provider interface for the translation engine.
 */
const path = require('path');
const translateApi = require(path.join(__dirname, '..', 'lib', 'translate-api'));

const PROVIDER_NAME = 'google-translate';

/**
 * @param {string} text - Source text to translate
 * @param {{ from?: string, to?: string, raw?: boolean }} opts - from (e.g. 'auto', 'en'), to (e.g. 'ta')
 * @returns {Promise<{ text: string, from?: { language?: { iso?: string } }, raw?: string }>}
 */
async function translate(text, opts) {
  const options = { from: opts?.from || 'auto', to: opts?.to || 'en', raw: opts?.raw || false };
  if (opts?.appsScriptUrl) {
    options.appsScriptUrl = opts.appsScriptUrl;
  }
  const result = await translateApi(text, options);
  return {
    text: result.text || '',
    from: result.from,
    raw: result.raw
  };
}

function getName() {
  return PROVIDER_NAME;
}

module.exports = { translate, getName, PROVIDER_NAME };
