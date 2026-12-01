/** 記事 Markdown に書くマーカー（remark で HTML ウィジェットに置換） */
export const WIKIPEDIA_CATEGORY_URL_MARKER = '@@wikipedia-category-url@@';
export const WIKIPEDIA_RANDOM_IN_CATEGORY_URL_MARKER =
  '@@wikipedia-random-in-category-url@@';

/** ガチャ用 URL ウィジェットのプレースホルダ（単独段落） */
export const WIKIPEDIA_RANDOM_IN_CATEGORY_PLACEHOLDER = '[ここに入れて]';

/**
 * カテゴリー名から ja.wikipedia の Category URL を組み立てる。
 * @param {string} categoryName 「Category:」を除いた名前
 */
export function buildJapaneseWikipediaCategoryUrl(categoryName) {
  const name = categoryName.trim().replace(/ /g, '_');
  if (!name) return '';
  const encoded = encodeURIComponent(name).replace(/%20/g, '_');
  return `https://ja.wikipedia.org/wiki/Category:${encoded}`;
}

/**
 * カテゴリー名から「カテゴリ内でおまかせ表示」（RandomInCategory）URL を組み立てる。
 * @param {string} categoryName 「Category:」を除いた名前
 */
export function buildJapaneseWikipediaRandomInCategoryUrl(categoryName) {
  const name = categoryName.trim().replace(/ /g, '_');
  if (!name) return '';
  const encoded = encodeURIComponent(name).replace(/%20/g, '_');
  return `https://ja.wikipedia.org/wiki/Special:RandomInCategory/${encoded}`;
}

export function postHasWikipediaCategoryUrlTool(body) {
  const text = body ?? '';
  return (
    text.includes(WIKIPEDIA_CATEGORY_URL_MARKER) ||
    text.includes(WIKIPEDIA_RANDOM_IN_CATEGORY_URL_MARKER) ||
    text.includes(WIKIPEDIA_RANDOM_IN_CATEGORY_PLACEHOLDER)
  );
}