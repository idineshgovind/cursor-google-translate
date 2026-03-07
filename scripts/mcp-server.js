#!/usr/bin/env node
/**
 * MCP server for cursor-google-translate. Exposes translation tools over stdio.
 * Cursor spawns: node scripts/mcp-server.js
 */
const path = require('path');
const readline = require('readline');

const pluginRoot = path.resolve(__dirname, '..');
const { translateWithContext } = require(path.join(__dirname, 'translate-with-context.js'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));
const languages = require(path.join(pluginRoot, 'lib', 'translate-api', 'languages.js'));
const translate = require(path.join(pluginRoot, 'lib', 'translate-api'));
const fs = require('fs');

const TOOLS = [
  {
    name: 'translate',
    description: 'Translate text to a target language using Google Translate. Returns translated text only. Uses retry and translation memory.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to translate' },
        targetLanguage: { type: 'string', description: 'Target language code (e.g. en, ta, fr)' }
      },
      required: ['text', 'targetLanguage']
    }
  },
  {
    name: 'translate_text',
    description: 'Quick translation: translate text to a target language. Use when the user needs fast translation of selected or arbitrary text. Uses the same engine as translate (retry, memory).',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to translate' },
        targetLanguage: { type: 'string', description: 'Target language code (e.g. en, ta, fr)' }
      },
      required: ['text', 'targetLanguage']
    }
  },
  {
    name: 'detect_language',
    description: 'Detect the language of the given text. Returns ISO language code.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to detect' }
      },
      required: ['text']
    }
  },
  {
    name: 'translate_batch',
    description: 'Translate multiple strings to a target language. Returns array of translated strings.',
    inputSchema: {
      type: 'object',
      properties: {
        textArray: { type: 'array', items: { type: 'string' }, description: 'Strings to translate' },
        targetLanguage: { type: 'string', description: 'Target language code' }
      },
      required: ['textArray', 'targetLanguage']
    }
  },
  {
    name: 'translate_file',
    description: 'Translate all translatable text content from a file path. Returns object with path and translated segments or error.',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Absolute or relative path to file' },
        targetLanguage: { type: 'string', description: 'Target language code' }
      },
      required: ['filePath', 'targetLanguage']
    }
  },
  {
    name: 'scan_localization_files',
    description: 'Scan the given directory for localization resource files (strings.xml, locales/*.json, Localizable.strings, etc.). Returns list of file paths.',
    inputSchema: {
      type: 'object',
      properties: {
        rootPath: { type: 'string', description: 'Root directory to scan (default: current working directory)' }
      }
    }
  },
  {
    name: 'list_languages',
    description: 'Return supported language codes (ISO 639-1) for translation.',
    inputSchema: { type: 'object', properties: {} }
  }
];

function send(msg) {
  console.log(JSON.stringify(msg));
}

async function handleTranslate(text, targetLanguage) {
  const rootDir = process.cwd();
  const config = configLoader.loadConfig(rootDir);
  return translateWithContext(text, targetLanguage, '', {
    rootDir,
    placeholderPatterns: config.placeholderPatterns || [],
    immediate: true
  });
}

async function handleDetectLanguage(text) {
  const result = await translate(text, { from: 'auto', to: 'en' });
  return result.from.language.iso || '';
}

async function handleTranslateBatch(textArray, targetLanguage) {
  const rootDir = process.cwd();
  const config = configLoader.loadConfig(rootDir);
  const out = [];
  for (const text of textArray) {
    const result = await translateWithContext(String(text), targetLanguage, '', {
      rootDir,
      placeholderPatterns: config.placeholderPatterns || [],
      immediate: true
    });
    out.push(result);
  }
  return out;
}

async function handleTranslateFile(filePath, targetLanguage) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  let content;
  try {
    content = fs.readFileSync(abs, 'utf8');
  } catch (e) {
    return { error: e.message };
  }
  const lines = content.split(/\n/);
  const translated = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith('#')) {
      translated.push(line);
      continue;
    }
    try {
      const res = await handleTranslate(t, targetLanguage);
      translated.push(res);
    } catch (e) {
      translated.push(line);
    }
  }
  return { path: filePath, translated };
}

function handleScanLocalization(rootPath) {
  const { spawnSync } = require('child_process');
  const scanScript = path.join(__dirname, 'localization-scanner.js');
  const r = spawnSync(process.execPath, [scanScript, rootPath || process.cwd()], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024
  });
  if (r.error) return [];
  try {
    return JSON.parse(r.stdout || '[]');
  } catch (e) {
    return [];
  }
}

function handleListLanguages() {
  const codes = Object.keys(languages).filter((k) => k !== 'auto' && typeof languages[k] === 'string');
  return codes.sort();
}

async function callTool(name, args) {
  switch (name) {
    case 'translate':
    case 'translate_text':
      return await handleTranslate(args.text, args.targetLanguage || 'en');
    case 'detect_language':
      return await handleDetectLanguage(args.text);
    case 'translate_batch':
      return await handleTranslateBatch(args.textArray || [], args.targetLanguage || 'en');
    case 'translate_file':
      return await handleTranslateFile(args.filePath, args.targetLanguage || 'en');
    case 'scan_localization_files':
      return handleScanLocalization(args.rootPath);
    case 'list_languages':
      return handleListLanguages();
    default:
      throw new Error('Unknown tool: ' + name);
  }
}

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', async (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch (e) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }
  const id = msg.id;
  const method = msg.method;
  const params = msg.params || {};

  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        serverInfo: { name: 'cursor-google-translate', version: '1.0.0' },
        capabilities: { tools: {} }
      }
    });
    return;
  }

  if (method === 'notifications/initialized') return;

  if (method === 'tools/list') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        tools: TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: t.inputSchema
        }))
      }
    });
    return;
  }

  if (method === 'tools/call') {
    const name = params.name;
    const arguments_ = params.arguments || {};
    try {
      const result = await callTool(name, arguments_);
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: typeof result === 'string' ? result : JSON.stringify(result) }],
          isError: false
        }
      });
    } catch (err) {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: err.message || String(err) }],
          isError: true
        }
      });
    }
    return;
  }

  send({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } });
});
