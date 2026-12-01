import {
  buildJapaneseWikipediaCategoryUrl,
  buildJapaneseWikipediaRandomInCategoryUrl,
} from './wikipedia-category-url.js';

const COPY_LABEL_DEFAULT = 'コピー';
const COPY_LABEL_DONE = 'コピーしました';

/** @type {WeakMap<HTMLButtonElement, number>} */
const copyResetTimers = new WeakMap();

function resetCopyButtonLabel(copyButton) {
  const timer = copyResetTimers.get(copyButton);
  if (timer != null) {
    window.clearTimeout(timer);
    copyResetTimers.delete(copyButton);
  }
  copyButton.textContent = COPY_LABEL_DEFAULT;
  copyButton.setAttribute('aria-label', COPY_LABEL_DEFAULT);
}

async function copyToolUrl(link, copyButton) {
  const url = link.getAttribute('href');
  if (!url || url === '#') return;

  try {
    await navigator.clipboard.writeText(url);
  } catch {
    window.prompt('URLをコピーしてください', url);
    return;
  }

  resetCopyButtonLabel(copyButton);
  copyButton.textContent = COPY_LABEL_DONE;
  copyButton.setAttribute('aria-label', COPY_LABEL_DONE);
  const timer = window.setTimeout(() => resetCopyButtonLabel(copyButton), 1500);
  copyResetTimers.set(copyButton, timer);
}

function showCategoryUrl(root) {
  const input = root.querySelector('.wikipedia-category-url-tool-input');
  const result = root.querySelector('[data-wikipedia-category-url-result]');
  const link = root.querySelector('[data-wikipedia-category-url-link]');
  const copyButton = root.querySelector('[data-wikipedia-category-url-copy]');
  if (!(input instanceof HTMLInputElement) || !result || !(link instanceof HTMLAnchorElement)) {
    return;
  }

  const variant = root.getAttribute('data-wikipedia-category-url-variant');
  const url =
    variant === 'random'
      ? buildJapaneseWikipediaRandomInCategoryUrl(input.value)
      : buildJapaneseWikipediaCategoryUrl(input.value);
  if (!url) {
    result.hidden = true;
    link.removeAttribute('href');
    link.textContent = '';
    if (copyButton instanceof HTMLButtonElement) {
      copyButton.hidden = true;
      resetCopyButtonLabel(copyButton);
    }
    return;
  }

  link.href = url;
  link.textContent = url;
  result.hidden = false;
  if (copyButton instanceof HTMLButtonElement) {
    resetCopyButtonLabel(copyButton);
    copyButton.hidden = false;
  }
}

/**
 * 記事内の Wikipedia カテゴリー URL ウィジェットを初期化する。
 * @param {ParentNode} [scope]
 */
export function initWikipediaCategoryUrlTools(scope = document) {
  const roots = scope.querySelectorAll('[data-wikipedia-category-url-tool]');
  for (const root of roots) {
    const form = root.querySelector('.wikipedia-category-url-tool-form');
    if (!(form instanceof HTMLFormElement)) continue;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      showCategoryUrl(root);
    });

    const link = root.querySelector('[data-wikipedia-category-url-link]');
    const copyButton = root.querySelector('[data-wikipedia-category-url-copy]');
    if (link instanceof HTMLAnchorElement && copyButton instanceof HTMLButtonElement) {
      copyButton.setAttribute('aria-label', COPY_LABEL_DEFAULT);
      copyButton.addEventListener('click', () => {
        copyToolUrl(link, copyButton);
      });
    }
  }
}