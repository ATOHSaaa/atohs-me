import { searchBooks } from './creators-api';

interface Env {
  ASSETS: Fetcher;
  AMAZON_CREATORS_CREDENTIAL_ID?: string;
  AMAZON_CREATORS_CREDENTIAL_SECRET?: string;
  AMAZON_PARTNER_TAG?: string;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function handleBookSearch(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'method_not_allowed' }, 405);
  }

  const url = new URL(request.url);
  const keywords = url.searchParams.get('q') ?? url.searchParams.get('keywords') ?? '';
  const author = url.searchParams.get('author') ?? '';

  if (keywords.length > 120 || author.length > 80) {
    return json({ error: 'query_too_long' }, 400);
  }

  try {
    const items = await searchBooks(env, {
      keywords: keywords || undefined,
      author: author || undefined,
    });
    return json({ items });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'unknown';
    if (msg === 'search_not_configured') {
      return json(
        {
          error: 'search_not_configured',
          message:
            '書籍検索APIが未設定です。Cloudflare Worker に Creators API の認証情報を登録してください。',
        },
        503,
      );
    }
    if (msg === 'query_required') {
      return json({ error: 'query_required' }, 400);
    }
    return json({ error: 'search_failed', message: msg }, 502);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/books/search' || pathname === '/api/books/search/') {
      return handleBookSearch(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};