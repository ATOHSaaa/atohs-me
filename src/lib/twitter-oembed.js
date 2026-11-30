const TWEET_URL_PREFIX =
  /^(https?:\/\/(?:twitter\.com|x\.com)\/[A-Za-z0-9_]+\/status\/\d+)/;

export function normalizeTweetUrl(url) {
  const match = String(url).match(TWEET_URL_PREFIX);
  return match?.[1] ?? null;
}

export function parseTweetUsername(url) {
  const match = String(url).match(
    /^(?:https?:\/\/)?(?:twitter\.com|x\.com)\/([A-Za-z0-9_]+)\/status\/\d+/,
  );
  return match?.[1] ?? null;
}

export function extractTweetTextFromOembedHtml(html) {
  const pMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (!pMatch) return '';

  let inner = pMatch[1];
  inner = inner.replace(/<br\s*\/?>/gi, '\n');
  inner = inner.replace(
    /<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,
    (_, href, text) => {
      const label = text.replace(/<[^>]+>/g, '').trim();
      return label || href;
    },
  );
  inner = inner.replace(/<[^>]+>/g, '');
  inner = inner
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
      String.fromCharCode(parseInt(h, 16)),
    )
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

  return inner.trim();
}

/**
 * @param {string} url
 * @returns {Promise<{ url: string; text: string; authorName: string; authorUrl: string; username: string }>}
 */
export async function fetchTwitterOembed(url) {
  const normalized = normalizeTweetUrl(url);
  if (!normalized) {
    throw new Error(`Invalid tweet URL: ${url}`);
  }

  const endpoint = new URL('https://publish.twitter.com/oembed');
  endpoint.searchParams.set('url', normalized);
  endpoint.searchParams.set('omit_script', 'true');
  endpoint.searchParams.set('hide_thread', 'true');
  endpoint.searchParams.set('dnt', 'true');

  const response = await fetch(endpoint, {
    headers: {
      'User-Agent': 'atohs-me-blog-oembed/1.0',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Twitter oEmbed failed (${response.status}): ${normalized}`);
  }

  const data = await response.json();
  const username =
    parseTweetUsername(data.author_url ?? normalized) ??
    parseTweetUsername(normalized) ??
    '';

  return {
    url: normalized,
    text: extractTweetTextFromOembedHtml(data.html ?? ''),
    authorName: data.author_name ?? (username ? `@${username}` : ''),
    authorUrl: data.author_url ?? normalized,
    username,
  };
}

export function fallbackTwitterQuote(url) {
  const normalized = normalizeTweetUrl(url) ?? url;
  const username = parseTweetUsername(normalized) ?? '';
  return {
    url: normalized,
    text: '',
    authorName: username ? `@${username}` : 'X',
    authorUrl: username ? `https://x.com/${username}` : normalized,
    username,
  };
}