/**
 * Google Apps Script web app — uses LanguageApp (no API key, no auth).
 * GET-only so redirects work; matches Stack Overflow approach.
 *
 * SETUP:
 * 1. Go to https://script.google.com → New project.
 * 2. Replace the default Code.gs content with this entire file.
 * 3. Publish → Deploy as web app → Who has access: Anyone, even anonymous → Deploy.
 * 4. Copy the web app URL for the Node script.
 *
 * USAGE (GET):
 *   ?q=hello&source=en&target=fr
 * Returns: plain translated text (e.g. "bonjour")
 *
 * REF: https://developers.google.com/apps-script/reference/language/language-app
 */

var mock = {
  parameter: {
    q: 'hello',
    source: 'en',
    target: 'fr'
  }
};

function doGet(e) {
  e = e || mock;

  var sourceText = '';
  if (e.parameter.q) {
    sourceText = e.parameter.q;
  }

  var sourceLang = 'en';
  if (e.parameter.source) {
    sourceLang = e.parameter.source;
  }

  var targetLang = 'en';
  if (e.parameter.target) {
    targetLang = e.parameter.target;
  }

  var translatedText = sourceText;
  if (sourceText) {
    try {
      translatedText = LanguageApp.translate(sourceText, sourceLang, targetLang);
    } catch (err) {
      translatedText = sourceText;
    }
  }

  return ContentService
    .createTextOutput(translatedText)
    .setMimeType(ContentService.MimeType.TEXT);
}
