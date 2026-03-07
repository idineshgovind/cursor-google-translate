/**
 * Translation provider abstraction. Engine uses the active provider for API calls.
 * Default: Google Translate. Future providers can be registered here.
 */
const path = require('path');
const googleProvider = require(path.join(__dirname, 'google-translate-provider.js'));

const providers = new Map();
providers.set(googleProvider.getName(), googleProvider);

const DEFAULT_PROVIDER = googleProvider.getName();

function getProvider(name) {
  return providers.get(name || DEFAULT_PROVIDER) || googleProvider;
}

function registerProvider(name, impl) {
  if (impl && typeof impl.translate === 'function') providers.set(name, impl);
}

module.exports = { getProvider, registerProvider, DEFAULT_PROVIDER };
