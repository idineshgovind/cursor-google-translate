/**
 * Retry logic for failed translations: up to 3 attempts with exponential backoff (500ms, 1000ms, 2000ms).
 */
const path = require('path');
const translationStats = require(path.join(__dirname, 'translation-stats.js'));

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [500, 1000, 2000];

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Execute fn with retries.
 * @param {() => Promise<T>} fn - Async function to execute (e.g. translate call)
 * @returns {Promise<{ success: true, value: T } | { success: false, error: Error }>}
 */
async function withRetry(fn) {
  let lastErr;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const value = await fn();
      return { success: true, value };
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_ATTEMPTS - 1) {
        translationStats.recordRetry();
        const backoff = BACKOFF_MS[attempt] != null ? BACKOFF_MS[attempt] : BACKOFF_MS[BACKOFF_MS.length - 1] * Math.pow(2, attempt);
        await delay(backoff);
      }
    }
  }
  return { success: false, error: lastErr };
}

module.exports = { withRetry, MAX_ATTEMPTS, BACKOFF_MS };
