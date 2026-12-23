
// =================================
// 共通処理
// =================================

// HTML表示用のエスケープ
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

// URLの安全性チェック
function safeUrl(url) {
  try {
    const u = new URL(url, location.href);

    if (!['http:', 'https:'].includes(u.protocol)) {
      return '#';
    }

    return esc(u.href);
  } catch {
    return '#';
  }
}

// 検索対象の文字列をまとめる
function searchableText(x) {
  return [
    x.title,
    x.description,
    x.category,
    x.content,
    ...(Array.isArray(x.tags) ? x.tags : [])
  ].join(' ').toLowerCase();
}

// 検索語に一致するか
function matches(x, word) {
  return !word || searchableText(x).includes(word);
}

// JSONを読み込む
async function loadJson(path) {
  const response = await fetch(path);

  if (!response.ok) {
    throw new Error(path + ' の読み込みに失敗しました');
  }

  return response.json();
}


// =================================
// HTML要素
// =================================

const searchInput = document.querySelector('#site-search');
const clearButton = document.querySelector('#clear-search');
const searchCount = document.querySelector('#search-count');
const noResults = document.querySelector('#no-results');

const cards = document.querySelector('#cards');
const empty = document.querySelector('#empty');

const externalCards = document.querySelector('#external-cards');
const externalEmpty = document.querySelector('#external-empty');

const pickupContent = document.querySelector('#pickup-content');
const kaferNews = document.querySelector('#kafer-news');
const noticesContent = document.querySelector('#notices-content');

const sections = [
  document.querySelector('#pickup'),
  document.querySelector('#tools'),
  document.querySelector('#external-tools'),
  document.querySelector('#kafer'),
  document.querySelector('#notices')
];


// =================================
// データ
// =================================

let toolsData = [];
let externalData = [];
let pickupData = [];
let kaferData = null;
let noticesData = [];


// =================================
// 自作ツール
// =================================

function renderTools(word) {
  const found = toolsData.filter(x => matches(x, word));

  cards.innerHTML = found.map(x => `
    <a class="card" href="${safeUrl(x.url)}">
      <span class="icon">${esc(x.icon || '✦')}</span>
      <h3>${esc(x.title)}</h3>
      <p>${esc(x.description)}</p>
      <small>${esc(x.category || 'その他')}　↗</small>
    </a>
  `).join('');

  empty.hidden = found.length !== 0;

  return found.length;
}


// =================================
// 外部ツール
// =================================

function renderExternal(word) {
  const found = externalData.filter(x => matches(x, word));

  externalCards.innerHTML = found.map(x => `
    <a class="card"
       href="${safeUrl(x.url)}"
       target="_blank"
       rel="noopener noreferrer">
      <span class="icon">${esc(x.icon || '✦')}</span>
      <h3>${esc(x.title)}</h3>
      <p>${esc(x.description)}</p>
      <small>${esc(x.category || 'その他')}　↗</small>
    </a>
  `).join('');

  externalEmpty.hidden = found.length !== 0;

  return found.length;
}


// =================================
// EPISODE（最新3件表示）
// =================================

function renderPickup(word) {
  // 日付の新しい順に並べる
  const sorted = [...pickupData].sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  // 検索時は全件、通常時は最新3件
  const found = sorted.filter(x =>
    x.title && matches(x, word)
  );

  const display = word ? found : found.slice(0, 3);

  pickupContent.innerHTML = display.map(x => {
    const link = x.url
      ? `<a class="pickup-link"
            href="${safeUrl(x.url)}"
            target="_blank"
            rel="noopener noreferrer">
            ${esc(x.linkText || '詳しく見る')} ↗
         </a>`
      : '';

    return `
      <article class="pickup-card">
        <div class="pickup-meta">
          <span class="pickup-category">
            ${esc(x.category || 'エピソード')}
          </span>
          <time>${esc(x.date || '')}</time>
        </div>

        <h3>${esc(x.title)}</h3>
        <p>${esc(x.content || '')}</p>
        ${link}
      </article>
    `;
  }).join('');

  return found.length;
}

// =================================
// KAFer NEWS
// =================================

function renderKafer(word) {
  if (!kaferData || !kaferData.title || !matches(kaferData, word)) {
    kaferNews.innerHTML = '';
    return 0;
  }

  const link = kaferData.url
    ? `<a class="kafer-link"
          href="${safeUrl(kaferData.url)}"
          target="_blank"
          rel="noopener noreferrer">
          ${esc(kaferData.linkText || '関連情報を見る')} ↗
       </a>`
    : '';

  kaferNews.innerHTML = `
    <article class="kafer-card">
      <div class="kafer-meta">
        <span class="kafer-category">
          ${esc(kaferData.category || 'お知らせ')}
        </span>
        <time>${esc(kaferData.date || '')}</time>
      </div>

      <h3>${esc(kaferData.title)}</h3>
      <p>${esc(kaferData.content || '')}</p>
      ${link}
    </article>
  `;

  return 1;
}


// =================================
// お知らせ
// =================================

function renderNotices(word) {
  const found = noticesData.filter(x => matches(x, word));

  noticesContent.innerHTML = found.map(x => `
    <article class="notice">
      <time>${esc(x.date || '')}</time>
      <h3>${esc(x.title || '')}</h3>
      <p>${esc(x.content || '')}</p>
    </article>
  `).join('');

  return found.length;
}


// =================================
// 全体検索
// =================================

function renderAll() {
  const word = searchInput.value.trim().toLowerCase();

  const resultCounts = [
    renderPickup(word),
    renderTools(word),
    renderExternal(word),
    renderKafer(word),
    renderNotices(word)
  ];

  const total = resultCounts.reduce((sum, count) => sum + count, 0);

  // 検索結果がないセクションを隠す
  sections.forEach((section, index) => {
    section.hidden = word !== '' && resultCounts[index] === 0;
  });

  // 全体の検索件数
  if (word) {
    searchCount.textContent = `${total} 件の検索結果`;
  } else {
    searchCount.textContent = `全 ${total} 件のコンテンツ`;
  }

  // 全体で検索結果がない場合
  noResults.hidden = !word || total !== 0;
}


// =================================
// 検索欄の操作
// =================================

searchInput.addEventListener('input', renderAll);

clearButton.addEventListener('click', () => {
  searchInput.value = '';
  renderAll();
  searchInput.focus();
});


// =================================
// JSON読み込み
// =================================

async function initialize() {
  const results = await Promise.allSettled([
    loadJson('./tools.json'),
    loadJson('./external-tools.json'),
    loadJson('./pickup.json'),
    loadJson('./kafer.json'),
    loadJson('./notices.json')
  ]);

  // 自作ツール
  if (results[0].status === 'fulfilled') {
    toolsData = Array.isArray(results[0].value)
      ? results[0].value
      : [];
  } else {
    cards.innerHTML = '<p class="loading">tools.jsonを読み込めませんでした。</p>';
  }

  // 外部ツール
  if (results[1].status === 'fulfilled') {
    externalData = Array.isArray(results[1].value)
      ? results[1].value
      : [];
  } else {
    externalCards.innerHTML = '<p class="loading">external-tools.jsonを読み込めませんでした。</p>';
  }

  // PICK UP
  if (results[2].status === 'fulfilled') {
    const data = results[2].value;

    // 配列形式・従来の単体形式の両方に対応
    pickupData = Array.isArray(data)
      ? data
      : data && typeof data === 'object'
        ? [data]
        : [];

  } else {
    pickupContent.innerHTML = '<p class="loading">pickup.jsonを読み込めませんでした。</p>';
  }

  // KAFer NEWS
  if (results[3].status === 'fulfilled') {
    kaferData = results[3].value;
  } else {
    kaferNews.innerHTML = '<p class="loading">KAFer情報を読み込めませんでした。</p>';
  }

  // お知らせ
  if (results[4].status === 'fulfilled') {
    noticesData = Array.isArray(results[4].value)
      ? results[4].value
      : [];
  } else {
    noticesContent.innerHTML = '<p class="loading">お知らせを読み込めませんでした。</p>';
  }

  renderAll();
}

initialize();
