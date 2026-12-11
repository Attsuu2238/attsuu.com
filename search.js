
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
    if (!['http:', 'https:'].includes(u.protocol)) return '#';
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
    ...(Array.isArray(x.tags) ? x.tags : [])
  ].join(' ').toLowerCase();
}


// =================================
// 自作ツール
// =================================

const cards = document.querySelector('#cards');
const q = document.querySelector('#q');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');

let data = [];
let category = 'すべて';

function render() {
  const word = q.value.trim().toLowerCase();

  const found = data.filter(x =>
    (category === 'すべて' || x.category === category) &&
    (!word || searchableText(x).includes(word))
  );

  cards.innerHTML = found.map(x => `
    <a class="card" href="${safeUrl(x.url)}">
      <span class="icon">${esc(x.icon || '✦')}</span>
      <h3>${esc(x.title)}</h3>
      <p>${esc(x.description)}</p>
      <small>${esc(x.category || 'その他')}　↗</small>
    </a>
  `).join('');

  count.textContent = `${found.length} 件`;
  empty.hidden = found.length !== 0;
}

q.addEventListener('input', render);

document.querySelector('#filters').addEventListener('click', e => {
  const b = e.target.closest('button[data-cat]');
  if (!b) return;

  category = b.dataset.cat;

  document.querySelectorAll('#filters button').forEach(x =>
    x.classList.toggle('active', x === b)
  );

  render();
});

fetch('./tools.json')
  .then(r => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then(items => {
    data = Array.isArray(items) ? items : [];
    render();
  })
  .catch(() => {
    cards.textContent = 'tools.jsonを読み込めませんでした。';
    count.textContent = '';
    empty.hidden = true;
  });


// =================================
// 外部ツール
// =================================

const externalCards = document.querySelector('#external-cards');
const externalQ = document.querySelector('#external-q');
const externalCount = document.querySelector('#external-count');
const externalEmpty = document.querySelector('#external-empty');
const externalFilters = document.querySelector('#external-filters');

let externalData = [];
let externalCategory = 'すべて';

function renderExternal() {
  const word = externalQ.value.trim().toLowerCase();

  const found = externalData.filter(x =>
    (externalCategory === 'すべて' || (x.category || 'その他') === externalCategory) &&
    (!word || searchableText(x).includes(word))
  );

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

  externalCount.textContent = `${found.length} 件`;
  externalEmpty.hidden = found.length !== 0;
}

externalQ.addEventListener('input', renderExternal);

externalFilters.addEventListener('click', e => {
  const b = e.target.closest('button[data-cat]');
  if (!b) return;

  externalCategory = b.dataset.cat;

  externalFilters.querySelectorAll('button').forEach(x =>
    x.classList.toggle('active', x === b)
  );

  renderExternal();
});

fetch('./external-tools.json')
  .then(r => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then(items => {
    externalData = Array.isArray(items) ? items : [];

    const categories = [
      ...new Set(externalData.map(x => x.category || 'その他'))
    ];

    externalFilters.innerHTML =
      '<button class="active" data-cat="すべて">All</button>' +
      categories.map(c =>
        `<button data-cat="${esc(c)}">${esc(c)}</button>`
      ).join('');

    renderExternal();
  })
  .catch(() => {
    externalCards.textContent = 'external-tools.jsonを読み込めませんでした。';
    externalCount.textContent = '';
    externalEmpty.hidden = true;
  });


// =================================
// KAFer NEWS
// =================================

const kaferNews = document.querySelector('#kafer-news');

fetch('./kafer.json')
  .then(r => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then(item => {
    if (!item || !item.title) {
      kaferNews.textContent = '現在、掲載情報はありません。';
      return;
    }

    const link = item.url
      ? `<a class="kafer-link" href="${safeUrl(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.linkText || '関連情報を見る')} ↗</a>`
      : '';

    kaferNews.innerHTML = `
      <article class="kafer-card">
        <div class="kafer-meta">
          <span class="kafer-category">${esc(item.category || 'お知らせ')}</span>
          <time>${esc(item.date || '')}</time>
        </div>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.content || '')}</p>
        ${link}
      </article>
    `;
  })
  .catch(() => {
    kaferNews.textContent = 'KAFer情報を読み込めませんでした。';
  });


// =================================
// お知らせ
// =================================

const notices = document.querySelector('#notices');

fetch('./notices.json')
  .then(r => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then(items => {
    notices.innerHTML = items.map(x => `
      <article class="notice">
        <time>${esc(x.date)}</time>
        <h3>${esc(x.title)}</h3>
        <p>${esc(x.content)}</p>
      </article>
    `).join('') || '現在お知らせはありません。';
  })
  .catch(() => {
    notices.textContent = 'お知らせを読み込めませんでした。';
  });
