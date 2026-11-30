import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fallbackTwitterQuote, normalizeTweetUrl } from './twitter-oembed.js';

const cachePath = join(
  dirname(fileURLToPath(import.meta.url)),
  '../data/twitter-oembed-cache.json',
);

/** @type {Record<string, object> | null} */
let cache = null;

function loadCache() {
  if (cache) return cache;

  try {
    cache = JSON.parse(readFileSync(cachePath, 'utf8'));
  } catch {
    cache = {};
  }

  return cache;
}

function getCachedQuote(url) {
  const key = normalizeTweetUrl(url);
  if (!key) return null;

  const stored = loadCache()[key];
  if (!stored || typeof stored !== 'object') return null;

  return {
    url: key,
    text: typeof stored.text === 'string' ? stored.text : '',
    authorName:
      typeof stored.authorName === 'string'
        ? stored.authorName
        : fallbackTwitterQuote(key).authorName,
    authorUrl:
      typeof stored.authorUrl === 'string'
        ? stored.authorUrl
        : fallbackTwitterQuote(key).authorUrl,
    username:
      typeof stored.username === 'string'
        ? stored.username
        : fallbackTwitterQuote(key).username,
  };
}

/**
 * remark 用（同期）。`npm run twitter-oembed:refresh` でキャッシュを更新する。
 * @param {string} url
 */
export function getTwitterEmbedQuoteSync(url) {
  return getCachedQuote(url) ?? fallbackTwitterQuote(url);
}