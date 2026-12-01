/**
 * Wikipedia カテゴリー URL 確認用ウィジェット HTML
 * @param {'category' | 'random'} variant
 */
export function renderWikipediaCategoryUrlToolHtml(variant = 'category') {
  const inputId =
    variant === 'random'
      ? 'wikipedia-random-in-category-input'
      : 'wikipedia-category-url-input';
  return `<div class="wikipedia-category-url-tool" data-wikipedia-category-url-tool data-wikipedia-category-url-variant="${variant}">
  <form class="wikipedia-category-url-tool-form" action="#" method="get" novalidate>
    <label class="wikipedia-category-url-tool-label" for="${inputId}">
      カテゴリー名
    </label>
    <div class="wikipedia-category-url-tool-row">
      <input
        class="wikipedia-category-url-tool-input"
        id="${inputId}"
        name="category"
        type="text"
        inputmode="text"
        autocomplete="off"
        placeholder="例：日本の小説"
      />
      <button class="wikipedia-category-url-tool-submit" type="submit">表示</button>
    </div>
  </form>
  <div class="wikipedia-category-url-tool-result${
    variant === 'random' ? ' wikipedia-category-url-tool-result--inline-copy' : ''
  }" data-wikipedia-category-url-result hidden>
    <a
      class="wikipedia-category-url-tool-link"
      data-wikipedia-category-url-link
      href="#"
      target="_blank"
      rel="noopener noreferrer"
    ></a>${
      variant === 'random'
        ? `
    <button
      type="button"
      class="wikipedia-category-url-tool-copy"
      data-wikipedia-category-url-copy
      hidden
    >
      コピー
    </button>`
        : ''
    }
  </div>
</div>`;
}