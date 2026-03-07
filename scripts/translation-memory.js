/**
 * Translation memory: store and reuse translations by source text.
 * Structure: { "sourceText": { "ta": "translated", "fr": "..." } }
 * Uses in-memory cache and debounced save to avoid repeated file I/O before translation API.
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const memoryDir = path.join(pluginRoot, 'memory');
const memoryFile = path.join(memoryDir, 'translation-memory.json');

/** In-memory cache; loaded once per process, saved debounced. */
let cache = null;
let saveTimer = null;
const SAVE_DEBOUNCE_MS = 150;

function load() {
  if (cache !== null) return cache;
  try {
    const data = fs.readFileSync(memoryFile, 'utf8');
    cache = JSON.parse(data);
  } catch (e) {
    cache = {};
  }
  return cache;
}

function save(mem) {
  try {
    fs.mkdirSync(memoryDir, { recursive: true });
    fs.writeFileSync(memoryFile, JSON.stringify(mem, null, 2), 'utf8');
  } catch (e) {}
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (cache !== null) save(cache);
  }, SAVE_DEBOUNCE_MS);
}

function get(sourceText, targetLang) {
  const mem = load();
  const key = String(sourceText).trim();
  const lang = String(targetLang).toLowerCase();
  if (mem[key] && typeof mem[key][lang] === 'string') return mem[key][lang];
  return null;
}

function set(sourceText, targetLang, translated) {
  const mem = load();
  const key = String(sourceText).trim();
  const lang = String(targetLang).toLowerCase();
  if (!mem[key]) mem[key] = {};
  mem[key][lang] = translated;
  scheduleSave();
}

module.exports = { get, set, load, save };
