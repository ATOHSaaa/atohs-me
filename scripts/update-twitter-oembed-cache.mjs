import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fetchTwitterOembed,
  normalizeTweetUrl,
} from '../src/lib/twitter-oembed.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const blogDir = join(root, 'src/content/blog');
const outDir = join(root, 'src/data');
const outFile = join(outDir, 'twitter-oembed-cache.json');
const force = process.argv.includes('--force');

const STANDALONE_TWEET_LINE =
  /^https?:\/\/(?:twitter\.com|x\.com)\/[A-Za-z0-9_]+\/status\/\d+/;

function loadCache() {
  if (!existsSync(outFile)) return {};
  try {
    return JSON.parse(readFileSync(outFile, 'utf8'));
  } catch {
    return {};
  }
}

function collectTweetUrlsFromBlog() {
  /** @type {Set<string>} */
  const urls = new Set();

  for (const name of readdirSync(blogDir)) {
    if (!name.endsWith('.md')) continue;
    const body = readFileSync(join(blogDir, name), 'utf8');
    const lines = body.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!STANDALONE_TWEET_LINE.test(trimmed)) continue;
      const normalized = normalizeTweetUrl(trimmed);
      if (normalized) urls.add(normalized);
    }
  }

  return [...urls];
}

mkdirSync(outDir, { recursive: true });

const cache = loadCache();
const urls = collectTweetUrlsFromBlog();
let updated = 0;
let skipped = 0;

for (const url of urls) {
  if (!force && cache[url]?.text) {
    skipped += 1;
    continue;
  }

  cache[url] = await fetchTwitterOembed(url);
  updated += 1;
}

if (updated > 0) {
  writeFileSync(outFile, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
  console.log(
    `Updated twitter oEmbed cache (${updated} refreshed, ${skipped} skipped).`,
  );
} else {
  console.log(`Twitter oEmbed cache up to date (${skipped} entries).`);
}