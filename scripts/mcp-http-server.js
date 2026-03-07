#!/usr/bin/env node
/**
 * HTTP MCP server for cursor-google-translate.
 * When run, Cursor can connect via URL. Returns 401 until user authenticates
 * via Connect → Google OAuth (same flow as Slack: redirect_uri=cursor://anysphere.cursor-mcp/oauth/callback).
 *
 * Run: node scripts/mcp-http-server.js
 * Then add to Cursor MCP: { "url": "http://localhost:31999/mcp", "auth": { "CLIENT_ID": "your-google-client-id.apps.googleusercontent.com" } }
 */
const http = require('http');
const path = require('path');

const pluginRoot = path.resolve(__dirname, '..');
const { translateWithContext } = require(path.join(__dirname, 'translate-with-context.js'));
const configLoader = require(path.join(__dirname, 'config-loader.js'));
const languages = require(path.join(pluginRoot, 'lib', 'translate-api', 'languages.js'));
const translate = require(path.join(pluginRoot, 'lib', 'translate-api'));
const fs = require('fs');

const PORT = parseInt(process.env.MCP_HTTP_PORT || '31999', 10);
const BASE_URL = process.env.MCP_BASE_URL || `http://127.0.0.1:${PORT}`;

// In-memory: accepted tokens (Cursor sends Bearer token after OAuth). For production, validate with Google.
const validTokens = new Set();

const TOOLS = [
  { name: 'translate', description: 'Translate text to a target language using Google Translate.', inputSchema: { type: 'object', properties: { text: { type: 'string' }, targetLanguage: { type: 'string' } }, required: ['text', 'targetLanguage'] } },
  { name: 'translate_text', description: 'Quick translation to a target language.', inputSchema: { type: 'object', properties: { text: { type: 'string' }, targetLanguage: { type: 'string' } }, required: ['text', 'targetLanguage'] } },
  { name: 'detect_language', description: 'Detect the language of the given text.', inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } },
  { name: 'translate_batch', description: 'Translate multiple strings to a target language.', inputSchema: { type: 'object', properties: { textArray: { type: 'array', items: { type: 'string' } }, targetLanguage: { type: 'string' } }, required: ['textArray', 'targetLanguage'] } },
  { name: 'translate_file', description: 'Translate translatable content from a file.', inputSchema: { type: 'object', properties: { filePath: { type: 'string' }, targetLanguage: { type: 'string' } }, required: ['filePath', 'targetLanguage'] } },
  { name: 'scan_localization_files', description: 'Scan directory for localization files.', inputSchema: { type: 'object', properties: { rootPath: { type: 'string' } } } },
  { name: 'list_languages', description: 'Return supported language codes.', inputSchema: { type: 'object', properties: {} } }
];

async function handleTranslate(text, targetLanguage) {
  const rootDir = process.cwd();
  const config = configLoader.loadConfig(rootDir);
  return translateWithContext(text, targetLanguage, '', { rootDir, placeholderPatterns: config.placeholderPatterns || [] });
}

async function handleDetectLanguage(text) {
  const result = await translate(text, { from: 'auto', to: 'en' });
  return result.from && result.from.language ? result.from.language.iso || '' : '';
}

async function handleTranslateBatch(textArray, targetLanguage) {
  const rootDir = process.cwd();
  const config = configLoader.loadConfig(rootDir);
  const out = [];
  for (const text of textArray) {
    out.push(await translateWithContext(String(text), targetLanguage, '', { rootDir, placeholderPatterns: config.placeholderPatterns || [] }));
  }
  return out;
}

async function handleTranslateFile(filePath, targetLanguage) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  try {
    const content = fs.readFileSync(abs, 'utf8');
    const lines = content.split(/\n/);
    const translated = [];
    for (const line of lines) {
      const t = line.trim();
      if (!t || t.startsWith('#')) { translated.push(line); continue; }
      try { translated.push(await handleTranslate(t, targetLanguage)); } catch (e) { translated.push(line); }
    }
    return { path: filePath, translated };
  } catch (e) {
    return { error: e.message };
  }
}

function handleScanLocalization(rootPath) {
  const { spawnSync } = require('child_process');
  const r = spawnSync(process.execPath, [path.join(__dirname, 'localization-scanner.js'), rootPath || process.cwd()], { encoding: 'utf8', maxBuffer: 1024 * 1024 });
  try { return r.error ? [] : JSON.parse(r.stdout || '[]'); } catch (e) { return []; }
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

function getBearerToken(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

function isAuthenticated(req) {
  const token = getBearerToken(req);
  if (!token) return false;
  return validTokens.has(token);
}

// RFC 9728–style Protected Resource Metadata. Cursor uses this to build the auth URL (Google OAuth).
// Same idea as Slack: auth URL is the provider's (Google), redirect_uri=cursor://anysphere.cursor-mcp/oauth/callback.
function getProtectedResourceMetadata() {
  return {
    resource: BASE_URL + '/mcp',
    authorization_servers: [
      {
        issuer: 'https://accounts.google.com',
        authorization_endpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
        token_endpoint: 'https://oauth2.googleapis.com/token',
        scopes_supported: ['openid', 'email', 'profile', 'https://www.googleapis.com/auth/cloud-translation'],
        code_challenge_methods_supported: ['S256']
      }
    ]
  };
}

function send401(res, resourceMetadataUrl) {
  res.writeHead(401, {
    'Content-Type': 'application/json',
    'WWW-Authenticate': `Bearer realm="mcp", resource_metadata="${resourceMetadataUrl}"`
  });
  res.end(JSON.stringify({ error: 'Unauthorized', message: 'Needs authentication. Click Connect in Cursor MCP settings.' }));
}

function handleMcpPost(req, res, body) {
  if (!isAuthenticated(req)) {
    send401(res, BASE_URL + '/.well-known/oauth-protected-resource');
    return;
  }
  // Accept token on first authenticated request so subsequent requests work (Cursor may send the same token).
  const token = getBearerToken(req);
  if (token) validTokens.add(token);

  let msg;
  try {
    msg = JSON.parse(body);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }));
    return;
  }

  const id = msg.id;
  const method = msg.method;
  const params = msg.params || {};

  const reply = (result) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id, result }));
  };

  const replyErr = (code, message) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } }));
  };

  if (method === 'initialize') {
    reply({
      protocolVersion: '2024-11-05',
      serverInfo: { name: 'cursor-google-translate', version: '1.0.0' },
      capabilities: { tools: {} }
    });
    return;
  }

  if (method === 'notifications/initialized') {
    res.writeHead(202, { 'Content-Type': 'application/json' });
    res.end();
    return;
  }

  if (method === 'tools/list') {
    reply({
      tools: TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema }))
    });
    return;
  }

  if (method === 'tools/call') {
    const name = params.name;
    const arguments_ = params.arguments || {};
    callTool(name, arguments_)
      .then((result) => {
        reply({
          content: [{ type: 'text', text: typeof result === 'string' ? result : JSON.stringify(result) }],
          isError: false
        });
      })
      .catch((err) => {
        reply({
          content: [{ type: 'text', text: err.message || String(err) }],
          isError: true
        });
      });
    return;
  }

  replyErr(-32601, 'Method not found');
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', BASE_URL);
  const pathname = url.pathname;

  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname === '/.well-known/oauth-protected-resource') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getProtectedResourceMetadata()));
    return;
  }

  if (pathname === '/mcp') {
    if (req.method === 'GET') {
      if (!isAuthenticated(req)) {
        send401(res, BASE_URL + '/.well-known/oauth-protected-resource');
        return;
      }
      const token = getBearerToken(req);
      if (token) validTokens.add(token);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', server: 'cursor-google-translate' }));
      return;
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => handleMcpPost(req, res, body));
      return;
    }
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.error(`cursor-google-translate HTTP MCP: http://127.0.0.1:${PORT}/mcp`);
  console.error(`Metadata: ${BASE_URL}/.well-known/oauth-protected-resource`);
  console.error('Add to Cursor MCP with url and auth.CLIENT_ID (Google OAuth client with redirect_uri cursor://anysphere.cursor-mcp/oauth/callback)');
});
