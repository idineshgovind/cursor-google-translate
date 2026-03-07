/**
 * Translation via Google Apps Script web app (GET ?q=&source=&target=).
 * No API key; uses LanguageApp.translate() in Apps Script.
 * The web app URL is taken only from this plugin's .cursor-google-translate.json (appsScriptTranslateUrl). It cannot be overridden.
 */
const http = require('http');
const https = require('https');
const languages = require('./languages');

function getBaseUrl(opts) {
  const url = (opts && opts.appsScriptUrl) || '';
  const trimmed = String(url).trim();
  if (!trimmed || !trimmed.includes('script.google.com')) {
    const e = new Error('Apps Script URL is configured in this plugin\'s .cursor-google-translate.json (appsScriptTranslateUrl). Ensure that file exists in the cursor-google-translate folder.');
    e.code = 'CONFIG';
    throw e;
  }
  return trimmed;
}

function getUrl(url, redirectCount) {
  redirectCount = redirectCount || 0;
  const MAX_REDIRECTS = 5;
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const isHttps = u.protocol === 'https:';
    const lib = isHttps ? https : http;
    const req = lib.request({
      hostname: u.hostname,
      port: u.port || (isHttps ? 443 : 80),
      path: u.pathname + u.search,
      method: 'GET',
      headers: { 'User-Agent': 'Mozilla/5.0' }
    }, (res) => {
      if ((res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307 || res.statusCode === 308) && res.headers.location && redirectCount < MAX_REDIRECTS) {
        const nextUrl = new URL(res.headers.location, url).href;
        res.resume();
        getUrl(nextUrl, redirectCount + 1).then(resolve).catch(reject);
        return;
      }
      let raw = '';
      res.setEncoding('utf8');
      res.on('data', (ch) => { raw += ch; });
      res.on('end', () => resolve(raw));
    });
    req.on('error', reject);
    req.end();
  });
}

function translate(text, opts) {
  opts = opts || {};
  const from = opts.from || 'auto';
  const to = opts.to || 'en';

  const e = new Error();
  [from, to].forEach(function (lang) {
    if (lang && lang !== 'auto' && !languages.isSupported(lang)) {
      e.code = 400;
      e.message = "The language '" + lang + "' is not supported";
    }
  });
  if (e.code) {
    return Promise.reject(e);
  }

  const sourceLang = from === 'auto' ? '' : (languages.getCode(from) || from);
  const targetLang = languages.getCode(to) || to;

  const baseUrl = getBaseUrl(opts);
  const u = new URL(baseUrl);
  u.searchParams.set('q', text);
  u.searchParams.set('source', sourceLang);
  u.searchParams.set('target', targetLang);

  return getUrl(u.href).then(function (body) {
    const translatedText = (body || '').trim();
    return {
      text: translatedText,
      from: {
        language: { didYouMean: false, iso: sourceLang || to },
        text: { autoCorrected: false, value: '', didYouMean: false }
      },
      raw: body
    };
  }).catch(function (err) {
    const out = new Error(err.message || String(err));
    if (err.statusCode !== undefined && err.statusCode !== 200) {
      out.code = 'BAD_REQUEST';
    } else {
      out.code = 'BAD_NETWORK';
    }
    throw out;
  });
}

module.exports = translate;
module.exports.languages = languages;
