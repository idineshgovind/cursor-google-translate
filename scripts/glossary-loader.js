/**
 * Load glossary from project or plugin. Glossary overrides translation.
 * Structure: { "Source text": { "ta": "translated", "fr": "..." } }
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const pluginGlossary = path.join(pluginRoot, 'glossary', 'glossary.json');
const pluginKnowledgeBase = path.join(pluginRoot, 'knowledge-base', 'common-ui-phrases.json');

/** Cache glossary by rootDir to avoid repeated file I/O before translation API. */
const glossaryCacheByRoot = new Map();

function loadGlossary(rootDir) {
  const root = path.resolve(rootDir || process.cwd());
  const cached = glossaryCacheByRoot.get(root);
  if (cached !== undefined) return cached;

  const projectPath = path.join(root, 'glossary', 'glossary.json');
  let data = {};
  for (const p of [projectPath, pluginGlossary, pluginKnowledgeBase]) {
    try {
      const content = fs.readFileSync(p, 'utf8');
      const parsed = JSON.parse(content);
      for (const [key, val] of Object.entries(parsed)) {
        if (val && typeof val === 'object') data[key] = { ...(data[key] || {}), ...val };
      }
    } catch (e) {}
  }
  glossaryCacheByRoot.set(root, data);
  return data;
}

function getGlossaryTranslation(glossary, sourceText, targetLang) {
  const key = String(sourceText).trim();
  const lang = String(targetLang).toLowerCase();
  if (glossary[key] && typeof glossary[key][lang] === 'string') return glossary[key][lang];
  return null;
}

module.exports = { loadGlossary, getGlossaryTranslation };
