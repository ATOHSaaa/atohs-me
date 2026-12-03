import { PROMPTS, LABELS } from './prompts.js';

const KEY = 'atohs-30-book-challenge:v1';
const FONT =
  '"Noto Sans JP","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic UI",Meiryo,system-ui,sans-serif';
const MINCHO = '"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho",serif';
const BOOK_COLORS = ['#2f4a3d', '#6b2f35', '#2c3a52', '#8a6a35', '#4f5a5c', '#8c4a33', '#5b6136', '#4b3a55'];

const $ = (id) => document.getElementById(id);

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s.picks === 'object') return { picks: s.picks || {} };
  } catch {
    /* empty */
  }
  return { picks: {} };
}

const state = load();
let saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      alert('この端末に保存しきれませんでした。');
    }
  }, 120);
}

function pickCount() {
  return Object.keys(state.picks).filter((k) => state.picks[k]).length;
}

function updateProgress() {
  const n = pickCount();
  const bar = $('bar');
  const top = $('count-top');
  const make = $('make');
  if (bar) bar.style.width = `${(n / 30) * 100}%`;
  if (top) top.textContent = String(n);
  if (make) {
    make.disabled = n === 0;
    make.textContent = `画像にする（${n}冊）`;
  }
}

function colorOf(s) {
  let x = 0;
  for (const ch of String(s)) x = (x * 31 + ch.codePointAt(0)) >>> 0;
  return BOOK_COLORS[x % BOOK_COLORS.length];
}

function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const child of kids.flat()) if (child != null) node.append(child);
  return node;
}

async function searchBooks(q, mode) {
  const params = new URLSearchParams();
  if (mode === 'author') params.set('author', q);
  else params.set('q', q);
  const res = await fetch(`/api/books/search?${params}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || data.error || '検索に失敗しました');
  return data.items || [];
}

async function loadImg(url) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  return img;
}

function wrapText(ctx, text, maxW, maxLines) {
  const chars = [...text];
  const lines = [];
  let cur = '';
  for (const ch of chars) {
    const next = cur + ch;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = ch;
      if (lines.length >= maxLines) break;
    } else cur = next;
  }
  if (lines.length < maxLines && cur) lines.push(cur);
  if (lines.length === maxLines && lines.join('').length < text.length) {
    let last = lines[lines.length - 1];
    while (last && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

async function renderShelfImage() {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);

  g.fillStyle = '#111';
  g.font = `700 42px ${MINCHO}`;
  g.textAlign = 'center';
  g.fillText('わたしの30冊', w / 2, 72);

  g.font = `500 24px ${FONT}`;
  g.fillStyle = '#6f6b62';
  g.fillText('atohs.me', w / 2, 108);

  const cols = 5;
  const rows = 6;
  const padX = 54;
  const padTop = 140;
  const gap = 16;
  const cellW = (w - padX * 2 - gap * (cols - 1)) / cols;
  const coverH = Math.round(cellW * 1.45);
  const labelH = 52;
  const rowH = coverH + labelH + 8;

  for (let i = 0; i < 30; i++) {
    const n = i + 1;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padX + col * (cellW + gap);
    const y = padTop + row * (rowH + gap);
    const pick = state.picks[n];

    g.fillStyle = '#f2f2f0';
    g.fillRect(x, y, cellW, coverH);

    if (pick?.coverUrl) {
      try {
        const img = await loadImg(pick.coverUrl);
        const scale = Math.max(cellW / img.naturalWidth, coverH / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        const ox = x + (cellW - dw) / 2;
        const oy = y + (coverH - dh) / 2;
        g.save();
        g.beginPath();
        g.rect(x, y, cellW, coverH);
        g.clip();
        g.drawImage(img, ox, oy, dw, dh);
        g.restore();
      } catch {
        drawPlaceholder(g, x, y, cellW, coverH, pick);
      }
    } else if (pick) {
      drawPlaceholder(g, x, y, cellW, coverH, pick);
    }

    const label = LABELS[i] || PROMPTS[i];
    g.fillStyle = '#111';
    g.font = `600 17px ${FONT}`;
    g.textAlign = 'left';
    const lines = wrapText(g, `${n}. ${label}`, cellW, 2);
    lines.forEach((line, li) => {
      g.fillText(line, x, y + coverH + 22 + li * 22);
    });
  }

  return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

function drawPlaceholder(g, x, y, w, h, pick) {
  g.fillStyle = colorOf(pick.title || '');
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.font = `600 20px ${FONT}`;
  g.textAlign = 'center';
  const lines = wrapText(g, pick.title || '', w - 16, 4);
  const startY = y + h / 2 - ((lines.length - 1) * 24) / 2;
  lines.forEach((line, i) => g.fillText(line, x + w / 2, startY + i * 24));
}

function buildSearchPanel(n) {
  let mode = 'title';
  const wrap = el('div');
  const tabs = el('div', { class: 'tabs' });
  const tabTitle = el('button', { type: 'button', class: 'tab on' }, '題名で探す');
  const tabAuthor = el('button', { type: 'button', class: 'tab' }, '著者で探す');
  tabs.append(tabTitle, tabAuthor);

  const input = el('input', {
    type: 'search',
    placeholder: '本のタイトル',
    autocomplete: 'off',
    enterkeyhint: 'search',
  });
  const searchBtn = el('button', { type: 'button', class: 'btn primary' }, '検索');
  const row = el('div', { class: 'search-row' }, input, searchBtn);
  const status = el('p', { class: 'muted' });
  const err = el('p', { class: 'error', hidden: true });
  const results = el('div', { class: 'results' });

  function setMode(next) {
    mode = next;
    tabTitle.classList.toggle('on', mode === 'title');
    tabAuthor.classList.toggle('on', mode === 'author');
    input.placeholder = mode === 'author' ? '著者名' : '本のタイトル';
    input.value = '';
    results.replaceChildren();
    err.hidden = true;
    status.textContent = mode === 'author' ? '著者名でAmazon本を検索します（Creators API）' : 'タイトルでAmazon本を検索します（Creators API）';
  }

  tabTitle.addEventListener('click', () => setMode('title'));
  tabAuthor.addEventListener('click', () => setMode('author'));
  setMode('title');

  async function runSearch() {
    const q = input.value.trim();
    if (!q) return;
    err.hidden = true;
    results.replaceChildren();
    status.textContent = '検索中…';
    searchBtn.disabled = true;
    try {
      const items = await searchBooks(q, mode);
      status.textContent = items.length ? `${items.length}件` : '見つかりませんでした';
      for (const item of items) {
        const pickBtn = el('button', { type: 'button', class: 'btn ghost' }, '選ぶ');
        pickBtn.addEventListener('click', () => {
          state.picks[n] = {
            title: item.title,
            author: item.author,
            asin: item.asin,
            coverUrl: item.coverUrl,
            detailUrl: item.detailUrl,
          };
          save();
          updateProgress();
          renderList();
        });
        const img = item.coverUrl
          ? el('img', { src: item.coverUrl, alt: '', width: '48', height: '72', loading: 'lazy' })
          : el('span', { 'aria-hidden': 'true' });
        const meta = el('div', { class: 'result-meta' }, el('strong', {}, item.title), item.author ? el('span', {}, item.author) : null);
        results.append(el('div', { class: 'result' }, img, meta, pickBtn));
      }
    } catch (e) {
      status.textContent = '';
      err.hidden = false;
      err.textContent = e.message;
    } finally {
      searchBtn.disabled = false;
    }
  }

  searchBtn.addEventListener('click', runSearch);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runSearch();
  });

  const manual = el('div', { class: 'manual' });
  const titleIn = el('input', { type: 'text', placeholder: 'タイトル' });
  const authorIn = el('input', { type: 'text', placeholder: '著者（任意）' });
  const manualBtn = el('button', { type: 'button', class: 'btn ghost' }, '手入力で選ぶ');
  manualBtn.addEventListener('click', () => {
    const title = titleIn.value.trim();
    if (!title) return;
    state.picks[n] = { title, author: authorIn.value.trim(), coverUrl: '' };
    save();
    updateProgress();
    renderList();
  });
  manual.append(
    el('p', { class: 'muted' }, 'APIで見つからない本は手入力できます'),
    el('div', { class: 'field' }, el('label', {}, 'タイトル'), titleIn),
    el('div', { class: 'field' }, el('label', {}, '著者'), authorIn),
    manualBtn,
  );

  wrap.append(tabs, row, status, err, results, manual);
  return wrap;
}

const open = new Set();

function renderList() {
  const list = $('list');
  if (!list) return;
  list.replaceChildren();
  PROMPTS.forEach((prompt, idx) => {
    const n = idx + 1;
    const pick = state.picks[n];
    const card = el('li', { class: `card${open.has(n) ? ' open' : ''}` });
    const head = el('button', { type: 'button', class: 'card-head' }, el('span', { class: 'card-num' }, String(n)), el('span', { class: 'card-prompt' }, prompt), el('span', { class: `card-pick${pick ? ' has' : ''}` }, pick ? '選択済み' : '未選択'));
    const body = el('div', { class: 'card-body' });
    if (pick) {
      body.append(
        el('p', { class: 'muted' }, `${pick.title}${pick.author ? ` / ${pick.author}` : ''}`),
        el('div', { class: 'actions-row' }, el('button', { type: 'button', class: 'link-btn', onclick: () => { delete state.picks[n]; save(); updateProgress(); renderList(); } }, '選び直す')),
      );
    }
    body.append(buildSearchPanel(n));
    head.addEventListener('click', () => {
      if (open.has(n)) open.delete(n);
      else {
        open.clear();
        open.add(n);
      }
      renderList();
    });
    card.append(head, body);
    list.append(card);
  });
}

async function onMake() {
  const blob = await renderShelfImage();
  const url = URL.createObjectURL(blob);
  const box = $('preview');
  box.replaceChildren(
    el('h2', {}, 'できあがり'),
    el('img', { class: 'preview-img', src: url, alt: '30冊の表紙画像' }),
    el('div', { class: 'actions-row' },
      el('a', { class: 'btn primary', href: url, download: 'my-30-books.png' }, 'PNGを保存'),
    ),
  );
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetAll() {
  if (!confirm('選んだ30冊をすべて消しますか？')) return;
  state.picks = {};
  save();
  updateProgress();
  renderList();
}

function init() {
  renderList();
  updateProgress();
  $('make')?.addEventListener('click', onMake);
  $('reset')?.addEventListener('click', resetAll);
  if (new URLSearchParams(location.search).has('go')) {
    open.add(1);
    renderList();
    history.replaceState(null, '', location.pathname);
  }
}

init();