import { visit } from 'unist-util-visit';
import {
  WIKIPEDIA_CATEGORY_URL_MARKER,
  WIKIPEDIA_RANDOM_IN_CATEGORY_PLACEHOLDER,
  WIKIPEDIA_RANDOM_IN_CATEGORY_URL_MARKER,
} from './wikipedia-category-url.js';
import { renderWikipediaCategoryUrlToolHtml } from './wikipedia-category-url-html.js';

/** @returns {'category' | 'random' | null} */
function getToolMarkerVariant(paragraph) {
  const children = paragraph.children.filter(
    (child) => !(child.type === 'text' && !child.value.trim()),
  );
  if (children.length !== 1 || children[0].type !== 'text') return null;
  const text = children[0].value.trim();
  if (text === WIKIPEDIA_CATEGORY_URL_MARKER) return 'category';
  if (
    text === WIKIPEDIA_RANDOM_IN_CATEGORY_URL_MARKER ||
    text === WIKIPEDIA_RANDOM_IN_CATEGORY_PLACEHOLDER
  ) {
    return 'random';
  }
  return null;
}

/**
 * カテゴリー確認用・RandomInCategory 用マーカーをウィジェット HTML に置換する。
 */
export function remarkWikipediaCategoryUrl() {
  return (tree) => {
    visit(tree, 'paragraph', (node, index, parent) => {
      if (index == null || !parent) return;
      const variant = getToolMarkerVariant(node);
      if (!variant) return;

      parent.children[index] = {
        type: 'html',
        value: renderWikipediaCategoryUrlToolHtml(variant),
      };
    });
  };
}