/**
 * Framework adapters: detect format, read/write localization files.
 * Scanner and workflows can use getAdapterFor(rootDir) to get the best adapter.
 */
const path = require('path');
const fs = require('fs');

const androidAdapter = require('./android-adapter.js');
const reactI18nextAdapter = require('./react-i18next-adapter.js');
const flutterAdapter = require('./flutter-adapter.js');
const iosAdapter = require('./ios-adapter.js');

const adapters = [androidAdapter, reactI18nextAdapter, flutterAdapter, iosAdapter];

function getAdapterFor(rootDir) {
  const root = path.resolve(rootDir || process.cwd());
  for (const adapter of adapters) {
    if (adapter.detect && adapter.detect(root)) return adapter;
  }
  return null;
}

function getAdapterByFramework(framework) {
  const name = String(framework).toLowerCase();
  return adapters.find((a) => (a.framework || a.name || '').toLowerCase() === name) || null;
}

module.exports = { getAdapterFor, getAdapterByFramework, adapters };
