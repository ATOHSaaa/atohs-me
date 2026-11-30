function preconnectTwitter() {
  for (const href of [
    'https://syndication.twitter.com',
    'https://platform.twitter.com',
  ]) {
    if (document.querySelector(`link[rel="preconnect"][href="${href}"]`)) continue;
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = href;
    document.head.appendChild(link);
  }
}

/** @type {Promise<typeof window.twttr> | undefined} */
let widgetsPromise;

function loadTwitterWidgets() {
  if (widgetsPromise) return widgetsPromise;

  widgetsPromise = new Promise((resolve, reject) => {
    if (window.twttr?.widgets) {
      resolve(window.twttr);
      return;
    }

    preconnectTwitter();
    const script = document.createElement('script');
    script.src = 'https://platform.twitter.com/widgets.js';
    script.async = true;
    script.charset = 'utf-8';
    script.onload = () => {
      if (window.twttr?.widgets) resolve(window.twttr);
      else reject(new Error('twttr.widgets unavailable'));
    };
    script.onerror = () => reject(new Error('widgets.js failed to load'));
    document.body.appendChild(script);
  });

  return widgetsPromise;
}

/**
 * @param {Element} target
 * @param {number} timeoutMs
 */
function waitForTweetIframe(target, timeoutMs = 20_000) {
  return new Promise((resolve, reject) => {
    const started = performance.now();

    const check = () => {
      const iframe = target.querySelector(
        'iframe.twitter-tweet-rendered, iframe[id^="twitter-widget"]',
      );
      if (iframe instanceof HTMLIFrameElement && iframe.offsetHeight > 80) {
        resolve(iframe);
        return;
      }
      const widget = target.querySelector('twitter-widget');
      if (widget instanceof HTMLElement && widget.offsetHeight > 80) {
        resolve(widget);
        return;
      }
      if (performance.now() - started > timeoutMs) {
        reject(new Error('twitter iframe timeout'));
        return;
      }
      requestAnimationFrame(check);
    };

    check();
  });
}

/**
 * カードを本文と同じ幅の枠で計測してから高さを固定する（画面外計測だとズレる）。
 * @param {Element} root
 * @param {Element} fallback
 * @param {Element} target
 */
function measureAndLockHeight(root, fallback, target) {
  target.classList.remove('twitter-embed-target--prerender');
  target.classList.add('twitter-embed-target--measure');

  const widget = target.querySelector('twitter-widget');
  const iframe = target.querySelector(
    'iframe.twitter-tweet-rendered, iframe[id^="twitter-widget"]',
  );

  let cardHeight = 0;
  if (widget instanceof HTMLElement && widget.offsetHeight > 0) {
    cardHeight = widget.offsetHeight;
  } else if (iframe instanceof HTMLIFrameElement && iframe.offsetHeight > 0) {
    cardHeight = iframe.offsetHeight;
  } else {
    cardHeight = target.scrollHeight;
  }

  const fallbackHeight = fallback.offsetHeight;
  const locked = Math.ceil(Math.max(fallbackHeight, cardHeight, 1));

  root.style.setProperty('--twitter-embed-height', `${locked}px`);
  root.classList.add('twitter-embed--height-locked');

  target.classList.remove('twitter-embed-target--measure');
}

/**
 * 引用を表示したまま画面外でカードを組み立て、iframe 完成後に一度だけ差し替える。
 */
export function initBlogTwitterEmbeds() {
  const modernRoots = document.querySelectorAll(
    '.twitter-embed:has(.twitter-embed-target):not([data-twitter-loaded])',
  );

  /** @type {IntersectionObserver | undefined} */
  let observer;

  async function hydrate(root) {
    const target = root.querySelector('.twitter-embed-target');
    const fallback = root.querySelector('.twitter-embed-fallback');
    if (!target || !fallback) return;

    target.classList.add('twitter-embed-target--prerender');

    try {
      const twttr = await loadTwitterWidgets();
      await twttr.widgets.load(target);
      await waitForTweetIframe(target);

      measureAndLockHeight(root, fallback, target);

      root.classList.add('twitter-embed--show-card');
      target.classList.remove('twitter-embed-target--prerender');
      target.removeAttribute('aria-hidden');
      fallback.setAttribute('aria-hidden', 'true');
      root.setAttribute('data-twitter-loaded', '');
    } catch {
      target.classList.remove('twitter-embed-target--prerender');
      /* 引用表示のまま */
    }
  }

  if (modernRoots.length) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const root = entry.target;
          observer?.unobserve(root);
          void hydrate(root);
        }
      },
      { rootMargin: '320px 0px', threshold: 0 },
    );
    modernRoots.forEach((root) => observer?.observe(root));
  }

  const legacyBlocks = document.querySelectorAll(
    '.twitter-embed:not(:has(.twitter-embed-target)) blockquote.twitter-tweet',
  );
  if (!legacyBlocks.length) return;

  void (async () => {
    try {
      const twttr = await loadTwitterWidgets();
      for (const blockquote of legacyBlocks) {
        const root = blockquote.closest('.twitter-embed');
        if (!root || root.hasAttribute('data-twitter-loaded')) continue;
        await twttr.widgets.load(root ?? blockquote);
        root?.setAttribute('data-twitter-loaded', '');
      }
    } catch {
      /* 表示なしのまま */
    }
  })();
}