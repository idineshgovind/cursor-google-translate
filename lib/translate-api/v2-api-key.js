/**
 * Cloud Translation API v2 (Basic) with API key.
 * User creates a GCP project, enables the API, creates an API key — usage is billed to their project.
 * No OAuth; no cost to the plugin author.
 */
const got = require('got');
const languages = require('./languages');

const V2_URL = 'https://translation.googleapis.com/language/translate/v2';

/**
 * Map plugin language code to v2 (e.g. zh-cn -> zh-CN, iw -> he).
 */
function toV2LanguageCode(code) {
  if (!code || code === 'auto') return undefined;
  const c = languages.getCode ? languages.getCode(code) : code;
  const map = { 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW', 'iw': 'he', 'nb': 'no' };
  return map[c] || c;
}

/**
 * Translate one or more strings via v2 with API key.
 * @param {string[]} contents - Strings to translate.
 * @param {{ from?: string, to: string }} opts
 * @param {{ apiKey: string }} config - apiKey from config or MCP auth.
 * @returns {Promise<{ text: string, from?: { language?: { iso?: string } }, translations?: string[] }>}
 */
async function translateV2(contents, opts, config) {
  const apiKey = config.apiKey;
  if (!apiKey || typeof apiKey !== 'string') {
    throw new Error(
      'Google Translate API key is required.\n' +
      'Get your key: https://console.cloud.google.com/projectselector2/apis/credentials → Create credentials → API key (enable Cloud Translation API first).\n' +
      'Then set "googleTranslateApiKey" in .cursor-google-translate.json or GOOGLE_TRANSLATE_API_KEY in env.'
    );
  }

  const target = toV2LanguageCode(opts.to);
  if (!target) {
    const e = new Error("The language '" + opts.to + "' is not supported");
    e.code = 400;
    throw e;
  }

  const source = opts.from && opts.from !== 'auto' ? toV2LanguageCode(opts.from) : undefined;

  const body = {
    q: contents.map(String),
    target,
    format: 'text'
  };
  if (source) body.source = source;

  const res = await got
    .post(V2_URL, {
      searchParams: { key: apiKey },
      json: body,
      responseType: 'json'
    })
    .catch(function (err) {
      const status = err.response && err.response.statusCode;
      let msg = err.message;
      if (err.response && err.response.body) {
        const b = err.response.body;
        const parsed = typeof b === 'object' && b.error ? b : {};
        msg = (parsed.error && parsed.error.message) || JSON.stringify(parsed);
      }
      const e = new Error('Translation API v2: ' + (msg || status || 'request failed'));
      e.code = status === 401 ? 'UNAUTHORIZED' : status === 403 ? 'FORBIDDEN' : status === 429 ? 'RATE_LIMIT' : 'BAD_REQUEST';
      e.statusCode = status;
      throw e;
    });

  const data = res.body && res.body.data;
  const translations = (data && data.translations) || [];
  const detectedCode = (translations[0] && translations[0].detectedSourceLanguage) || opts.from || '';

  return {
    translations: translations.map(function (t) { return t.translatedText || ''; }),
    from: {
      language: { iso: detectedCode },
      text: { value: '' }
    }
  };
}

function translateOne(text, opts, config) {
  return translateV2([text], opts, config).then(function (result) {
    return {
      text: (result.translations && result.translations[0]) || '',
      from: result.from,
      raw: undefined
    };
  });
}

function translateBatch(textArray, targetLang, config) {
  if (!textArray || textArray.length === 0) return Promise.resolve([]);
  const opts = { from: 'auto', to: targetLang };
  return translateV2(textArray, opts, config).then(function (result) {
    return result.translations || [];
  });
}

module.exports = {
  translateOne,
  translateBatch,
  translateV2,
  toV2LanguageCode
};
