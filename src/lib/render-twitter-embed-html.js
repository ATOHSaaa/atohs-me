import { TWITTER_EMBED_WIDTH } from './twitter-embed-constants.js';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * @param {string} url
 * @param {{ text: string; authorName: string; authorUrl: string }} quote
 */
export function renderTwitterEmbedHtml(url, quote) {
  const safeUrl = escapeHtml(url);
  const safeAuthorUrl = escapeHtml(quote.authorUrl || url);
  const safeAuthorName = escapeHtml(quote.authorName);
  const text = quote.text?.trim();

  const body = text
    ? `<p>${escapeHtml(text)}</p>`
    : `<p><a href="${safeUrl}">Xの投稿を見る</a></p>`;

  return `<div class="twitter-embed">
  <div class="twitter-embed-fallback">
    <blockquote class="twitter-embed-quote">
      ${body}
      <p class="twitter-embed-quote-meta"><a href="${safeAuthorUrl}" target="_blank" rel="noopener noreferrer">${safeAuthorName}</a><span class="twitter-embed-quote-sep" aria-hidden="true"> · </span><a class="twitter-embed-quote-source" href="${safeUrl}" target="_blank" rel="noopener noreferrer">元の投稿</a></p>
    </blockquote>
  </div>
  <div class="twitter-embed-target" aria-hidden="true">
    <blockquote class="twitter-tweet" data-align="center" data-width="${TWITTER_EMBED_WIDTH}" data-dnt="true"><a href="${safeUrl}"></a></blockquote>
  </div>
</div>`;
}