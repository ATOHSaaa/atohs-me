const TOKEN_URL = 'https://api.amazon.co.jp/auth/o2/token';
const SEARCH_URL = 'https://creatorsapi.amazon/catalog/v1/searchItems';
const MARKETPLACE = 'www.amazon.co.jp';

export interface BookSearchItem {
  asin: string;
  title: string;
  author: string;
  coverUrl: string;
  detailUrl: string;
}

interface TokenCache {
  token: string;
  expiresAtMs: number;
}

let tokenCache: TokenCache | null = null;

async function getAccessToken(
  credentialId: string,
  credentialSecret: string,
): Promise<string> {
  const now = Date.now();
  if (tokenCache && tokenCache.expiresAtMs > now + 60_000) {
    return tokenCache.token;
  }

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: credentialId,
      client_secret: credentialSecret,
      scope: 'creatorsapi::default',
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Creators API token failed (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = {
    token: data.access_token,
    expiresAtMs: now + data.expires_in * 1000,
  };
  return data.access_token;
}

function textValue(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const display = (node as { displayValue?: string }).displayValue;
  return typeof display === 'string' ? display : '';
}

function imageUrl(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const url = (node as { url?: string }).url;
  return typeof url === 'string' ? url : '';
}

function parseItems(raw: unknown, partnerTag: string): BookSearchItem[] {
  const root = raw as {
    searchResult?: { items?: unknown[] };
    items?: unknown[];
  };
  const items = root.searchResult?.items ?? root.items ?? [];
  const out: BookSearchItem[] = [];

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const asin = typeof row.asin === 'string' ? row.asin : '';
    if (!asin) continue;

    const itemInfo = row.itemInfo as Record<string, unknown> | undefined;
    const title = textValue(itemInfo?.title);
    const byLine = itemInfo?.byLineInfo as Record<string, unknown> | undefined;
    const contributors = byLine?.contributors as unknown[] | undefined;
    let author = '';
    if (Array.isArray(contributors) && contributors[0]) {
      author = textValue(contributors[0]);
    }

    const images = row.images as Record<string, unknown> | undefined;
    const primary = images?.primary as Record<string, unknown> | undefined;
    const coverUrl =
      imageUrl(primary?.large) ||
      imageUrl(primary?.medium) ||
      imageUrl(primary?.small);

    const detailUrl =
      typeof row.detailPageURL === 'string'
        ? row.detailPageURL
        : `https://www.amazon.co.jp/dp/${asin}?tag=${encodeURIComponent(partnerTag)}`;

    out.push({ asin, title: title || asin, author, coverUrl, detailUrl });
  }

  return out;
}

export async function searchBooks(
  env: {
    AMAZON_CREATORS_CREDENTIAL_ID?: string;
    AMAZON_CREATORS_CREDENTIAL_SECRET?: string;
    AMAZON_PARTNER_TAG?: string;
  },
  query: { keywords?: string; author?: string },
): Promise<BookSearchItem[]> {
  const credentialId = env.AMAZON_CREATORS_CREDENTIAL_ID?.trim();
  const credentialSecret = env.AMAZON_CREATORS_CREDENTIAL_SECRET?.trim();
  const partnerTag = env.AMAZON_PARTNER_TAG?.trim();

  if (!credentialId || !credentialSecret || !partnerTag) {
    throw new Error('search_not_configured');
  }

  const keywords = query.keywords?.trim();
  const author = query.author?.trim();
  if (!keywords && !author) {
    throw new Error('query_required');
  }

  const token = await getAccessToken(credentialId, credentialSecret);

  const body: Record<string, unknown> = {
    searchIndex: 'Books',
    partnerTag,
    marketplace: MARKETPLACE,
    itemCount: 10,
    resources: [
      'images.primary.medium',
      'images.primary.large',
      'itemInfo.title',
      'itemInfo.byLineInfo',
    ],
  };
  if (keywords) body.keywords = keywords;
  if (author) body.author = author;

  const res = await fetch(SEARCH_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'x-marketplace': MARKETPLACE,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Creators API search failed (${res.status}): ${text.slice(0, 300)}`);
  }

  const data = await res.json();
  return parseItems(data, partnerTag);
}