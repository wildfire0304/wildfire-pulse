import {
  fmtPct,
  fmtPrice,
  renderSparklineSVG,
  renderFearGreedGaugeSVG,
  renderHistoryAreaSVG,
  renderTreemapHTML,
  scoreColor
} from './charts.js';
import { GLOSSARY_TERMS, SUPPLY_CHAINS } from './reference-data.js';

const NAV_ITEMS = [
  // 行情 (9)
  { id: 'overview', group: 'market', label: '今日总览', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>' },
  { id: 'panic', group: 'market', label: '恐慌仪表盘', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>' },
  { id: 'sentiment', group: 'market', label: '市场情绪', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 12l3-3"/><path d="M7 16h10"/></svg>' },
  { id: 'drawdown', group: 'market', label: '板块回撤', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 9 4.5-9 4.5-9-4.5Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 17.5 9 4.5 9-4.5"/></svg>' },
  { id: 'heatmap', group: 'market', label: '板块热力图', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>' },
  { id: 'earnings', group: 'market', label: '财报日历', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>' },
  { id: 'screener', group: 'market', label: '股票筛选器', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>' },
  { id: 'levels', group: 'market', label: '关键点位', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>' },
  { id: 'chain', group: 'market', label: '产业链全景', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>' },
  // 工具 (3)
  { id: 'news', group: 'tools', label: '实时快讯', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' },
  { id: 'timeline', group: 'tools', label: '热点时间线', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>' },
  { id: 'glossary', group: 'tools', label: '术语词典', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>' }
];

const state = {
  snap: null,
  localServer: false,
  activeTab: 'overview',
  drawdownScope: 'sectors',
  drawdownSort: 'drawdown52w',
  heatmapScope: 'stocks',
  heatmapMode: 'change1d',
  earningsMode: 'upcoming',
  earningsQuery: '',
  earningsWatchOnly: false,
  screenerPreset: 'all',
  screenerSector: 'ALL',
  screenerQuery: '',
  newsCategory: '全部',
  newsQuery: '',
  glossaryCategory: '全部',
  glossaryQuery: ''
};

const $ = (sel) => document.querySelector(sel);

function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getAllTracked() {
  if (!state.snap) return [];
  return [...(state.snap.indices || []), ...(state.snap.sectors || []), ...(state.snap.stocks || [])];
}

function findSymbol(sym) {
  const s = (sym || '').toUpperCase();
  return getAllTracked().find((x) => x.symbol.toUpperCase() === s || (x.code && x.code.toUpperCase() === s));
}

function formatUtcToLocal(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('zh-CN', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function panicToneBadge(panicMeta) {
  if (!panicMeta) return '<span class="badge">暂无</span>';
  const cls =
    panicMeta.tone === 'danger'
      ? 'badge-down'
      : panicMeta.tone === 'warning'
      ? 'badge-warn'
      : panicMeta.tone === 'success'
      ? 'badge-up'
      : 'badge-primary';
  return `<span class="badge ${cls}">${esc(panicMeta.label)}</span>`;
}

// ---------------- Theme ----------------
function initTheme() {
  const saved = localStorage.getItem('wf_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  $('#themeToggleBtn').textContent = saved === 'dark' ? '☀️' : '🌙';
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('wf_theme', next);
  $('#themeToggleBtn').textContent = next === 'dark' ? '☀️' : '🌙';
}

// ---------------- Navigation & Modals ----------------
function renderNav() {
  const quickEl = $('#quickTabs');
  quickEl.innerHTML = NAV_ITEMS.map(
    (item) => `<button class="qtab ${state.activeTab === item.id ? 'active' : ''}" data-tab="${item.id}">${esc(item.label)}</button>`
  ).join('');

  const renderTile = (item) =>
    `<button class="nav-tile ${state.activeTab === item.id ? 'active' : ''}" data-tab="${item.id}">
      ${item.icon}
      <span>${esc(item.label)}</span>
    </button>`;

  $('#menuGridMarket').innerHTML = NAV_ITEMS.filter((x) => x.group === 'market').map(renderTile).join('');
  $('#menuGridTools').innerHTML = NAV_ITEMS.filter((x) => x.group === 'tools').map(renderTile).join('');
}

function switchTab(tabId, pushHash = true) {
  if (!NAV_ITEMS.some((x) => x.id === tabId)) tabId = 'overview';
  state.activeTab = tabId;
  if (pushHash && location.hash !== `#${tabId}`) {
    history.replaceState(null, '', `#${tabId}`);
  }
  renderNav();
  renderCurrentView();
  closeAllMenu();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openAllMenu() {
  $('#allMenuModal').classList.add('open');
  setTimeout(() => $('#sheetSearchInput')?.focus(), 40);
}

function closeAllMenu() {
  $('#allMenuModal').classList.remove('open');
  $('#sheetSearchResults').style.display = 'none';
}

function openStockModal(symbol) {
  const item = findSymbol(symbol);
  if (!item || !item.ok) return;
  const body = $('#stockModalBody');
  const maCell = (label, val, dist) => `
    <div style="background:var(--surface-soft);padding:10px;border-radius:10px;">
      <div class="muted" style="font-size:11px;">${label}</div>
      <div style="font-weight:700;margin:2px 0;">${val !== null ? fmtPrice(val, item.unit) : '次新积累中'}</div>
      <div class="${dist === null ? 'muted' : dist >= 0 ? 'up' : 'down'}" style="font-size:12px;">${dist !== null ? fmtPct(dist) : '—'}</div>
    </div>`;

  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;">
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:20px;">${esc(item.symbol)}</strong>
          <span style="font-size:16px;font-weight:600;">${esc(item.name)}</span>
          ${panicToneBadge(item.panicMeta)}
          ${item.isRecentIpo ? `<span class="badge badge-primary">${esc(item.ipoNote || '次新股')}</span>` : ''}
        </div>
        <div class="muted" style="margin-top:4px;">${esc(item.sector || item.role || '')} ${item.chain ? `· ${esc(item.chain)}` : ''}</div>
      </div>
      <button class="sheet-close" id="closeStockModalBtn" aria-label="关闭">✕</button>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:12px 14px;background:var(--surface-soft);border-radius:14px;margin-bottom:14px;">
      <div>
        <div style="font-size:26px;font-weight:800;font-variant-numeric:tabular-nums;">${fmtPrice(item.price, item.unit)}</div>
        <div style="font-size:12.5px;margin-top:2px;">
          今日 <span class="${item.change1d >= 0 ? 'up' : 'down'}" style="font-weight:700;">${fmtPct(item.change1d)}</span>
          &nbsp;·&nbsp; 近5日 <span class="${item.change5d >= 0 ? 'up' : 'down'}">${fmtPct(item.change5d)}</span>
          &nbsp;·&nbsp; 近20日 <span class="${item.change20d >= 0 ? 'up' : 'down'}">${fmtPct(item.change20d)}</span>
        </div>
      </div>
      <div>${renderSparklineSVG(item.sparkline, item.change5d >= 0, 130, 42)}</div>
    </div>

    <div class="grid-3" style="margin-bottom:14px;">
      <div style="background:var(--surface-soft);padding:10px;border-radius:10px;">
        <div class="muted" style="font-size:11px;">距高点回撤</div>
        <div class="down" style="font-size:16px;font-weight:800;">${fmtPct(item.drawdown52w)}</div>
        <div class="muted" style="font-size:11px;">52W高 ${fmtPrice(item.high52w, item.unit)}</div>
      </div>
      <div style="background:var(--surface-soft);padding:10px;border-radius:10px;">
        <div class="muted" style="font-size:11px;">RSI (14)</div>
        <div style="font-size:16px;font-weight:800;">${item.rsi14 ?? '—'}</div>
        <div class="muted" style="font-size:11px;">${item.rsi14 === null ? '交易日不足' : item.rsi14 < 35 ? '短期偏超卖' : item.rsi14 > 70 ? '短期偏热' : '中性区间'}</div>
      </div>
      <div style="background:var(--surface-soft);padding:10px;border-radius:10px;">
        <div class="muted" style="font-size:11px;">52周区间位置</div>
        <div style="font-size:16px;font-weight:800;">${item.rangePos52w ?? '—'}%</div>
        <div class="muted" style="font-size:11px;">52W低 ${fmtPrice(item.low52w, item.unit)}</div>
      </div>
    </div>

    <div class="grid-3" style="margin-bottom:14px;">
      ${maCell('MA20 偏离', item.ma20, item.distMa20)}
      ${maCell('MA50 偏离', item.ma50, item.distMa50)}
      ${maCell('MA200 年线', item.ma200, item.distMa200)}
    </div>

    ${
      item.focus3?.length
        ? `<div style="border:1px solid var(--border);border-radius:12px;padding:12px;margin-bottom:14px;">
            <div style="font-weight:700;font-size:13px;margin-bottom:6px;">🎯 财报 / 基本面盯三件事</div>
            <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--text-secondary);">
              ${item.focus3.map((f) => `<li style="margin-bottom:4px;">${esc(f)}</li>`).join('')}
            </ul>
          </div>`
        : ''
    }

    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:12px;">
      <span class="muted">交易所: ${esc(item.exchange || 'US')} · 样本天数: ${item.tradingDaysCount || '—'}</span>
      <div style="display:flex;gap:12px;">
        <a href="https://finance.yahoo.com/quote/${encodeURIComponent(item.symbol)}" target="_blank" rel="noreferrer">Yahoo Finance ↗</a>
        <a href="https://www.sec.gov/edgar/browse/?CIK=${encodeURIComponent(item.symbol)}" target="_blank" rel="noreferrer">SEC EDGAR ↗</a>
      </div>
    </div>
  `;

  $('#stockModal').classList.add('open');
  $('#closeStockModalBtn').addEventListener('click', closeStockModal);
}

function closeStockModal() {
  $('#stockModal').classList.remove('open');
}

// ---------------- Global Search ----------------
function queryMatches(rawQuery) {
  const q = (rawQuery || '').trim().toLowerCase();
  if (!q) return [];
  const hits = [];

  for (const nav of NAV_ITEMS) {
    if (nav.label.toLowerCase().includes(q) || nav.id.toLowerCase().includes(q)) {
      hits.push({ type: 'tab', id: nav.id, title: nav.label, sub: nav.group === 'market' ? '行情栏目' : '工具栏目' });
    }
  }

  for (const item of getAllTracked()) {
    if (!item.ok) continue;
    const hay = `${item.symbol} ${item.code || ''} ${item.name} ${item.enName || ''} ${item.chain || ''}`.toLowerCase();
    if (hay.includes(q)) {
      hits.push({
        type: 'stock',
        symbol: item.symbol,
        title: `${item.symbol} · ${item.name}`,
        sub: `${fmtPrice(item.price, item.unit)} (${fmtPct(item.change1d)}) · 回撤 ${fmtPct(item.drawdown52w)}`
      });
    }
  }

  for (const g of GLOSSARY_TERMS) {
    if (`${g.term} ${g.en} ${g.plain}`.toLowerCase().includes(q)) {
      hits.push({ type: 'glossary', term: g.term, title: `词典：${g.term}`, sub: g.en });
    }
  }

  return hits.slice(0, 8);
}

function executeHit(hit) {
  if (!hit) return;
  if (hit.type === 'tab') switchTab(hit.id);
  else if (hit.type === 'stock') {
    closeAllMenu();
    openStockModal(hit.symbol);
  } else if (hit.type === 'glossary') {
    state.glossaryQuery = hit.term;
    state.glossaryCategory = '全部';
    switchTab('glossary');
  }
}

function renderSearchBox(inputEl, boxEl) {
  const hits = queryMatches(inputEl.value);
  if (!hits.length) {
    boxEl.style.display = 'none';
    boxEl.classList.remove('open');
    return;
  }
  boxEl.innerHTML = hits
    .map(
      (h, idx) => `<div class="search-res-item ${idx === 0 ? 'selected' : ''}" data-hit-idx="${idx}">
        <span style="font-weight:600;">${esc(h.title)}</span>
        <span class="muted" style="font-size:12px;">${esc(h.sub)}</span>
      </div>`
    )
    .join('');
  boxEl.style.display = 'block';
  boxEl.classList.add('open');

  boxEl.querySelectorAll('.search-res-item').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.getAttribute('data-hit-idx'));
      executeHit(hits[idx]);
      boxEl.style.display = 'none';
      boxEl.classList.remove('open');
      inputEl.value = '';
    });
  });
}

// ---------------- View Renderers ----------------
function renderOverview() {
  const snap = state.snap;
  const indices = (snap.indices || []).filter((x) => x.ok);
  const cnn = snap.cnnFearGreed || {};
  const wf = snap.wildfireSentiment || {};
  const deepStocks = [...(snap.stocks || [])].filter((x) => x.ok).sort((a, b) => a.drawdown52w - b.drawdown52w).slice(0, 6);
  const hotEarn = (snap.earnings?.hotUpcoming || []).slice(0, 6);
  const latestNews = (snap.news?.items || []).slice(0, 6);

  return `
    <div class="page-head">
      <div>
        <h1>今日总览</h1>
        <p>8 大宏观与指数锚 · 双轨恐慌温度计 · 54 只美股实时回撤与事件雷达</p>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn" data-tab="panic">看恐慌仪表盘 →</button>
        <button class="btn" data-tab="drawdown">看板块回撤 →</button>
      </div>
    </div>

    <div class="grid-4" style="margin-bottom:14px;">
      ${indices
        .map(
          (x) => `<div class="kpi-card" data-open-stock="${esc(x.symbol)}">
            <div class="kpi-top">
              <div>
                <div class="kpi-code">${esc(x.code)}</div>
                <div class="kpi-name">${esc(x.name)}</div>
              </div>
              ${renderSparklineSVG(x.sparkline, x.change5d >= 0, 72, 24)}
            </div>
            <div class="kpi-val">${fmtPrice(x.price, x.unit)}</div>
            <div class="kpi-bottom">
              <span class="${x.change1d >= 0 ? 'up' : 'down'}" style="font-weight:700;">今日 ${fmtPct(x.change1d)}</span>
              <span class="muted">高点 ${fmtPct(x.drawdown52w)}</span>
            </div>
          </div>`
        )
        .join('')}
    </div>

    <div class="grid-2" style="margin-bottom:14px;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">恐慌温度计（双轨对照）</h2>
          <button class="chip" data-tab="panic">详细拆解 →</button>
        </div>
        <div class="grid-2" style="align-items:center;">
          <div>${renderFearGreedGaugeSVG(cnn.score, cnn.ratingZh, 'CNN 官方恐慌贪婪')}</div>
          <div class="stack-14">
            <div style="padding:12px;border-radius:12px;background:var(--surface-soft);">
              <div class="muted" style="font-size:12px;">Wildfire 透明公式自检分</div>
              <div style="font-size:24px;font-weight:800;color:${scoreColor(wf.score)};">${wf.score ?? '—'} <span style="font-size:14px;color:var(--text);">(${esc(wf.label || '—')})</span></div>
              <div class="muted" style="font-size:11.5px;margin-top:4px;">MA50 宽度 ${wf.breadth?.pctMa50 ?? '—'}% · RSI 中位数 ${wf.breadth?.medianRsi ?? '—'}</div>
            </div>
            <div style="font-size:12.5px;color:var(--text-secondary);">
              核心 34 股中：<strong>${wf.breadth?.deepCorrectionStocks ?? 0} 只</strong>跌入深熊区间（≤-20%），<strong>${wf.breadth?.oversoldCount ?? 0} 只</strong> RSI 短期超卖（&lt;35）。
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">回撤最深前 6 只核心股</h2>
          <button class="chip" data-tab="drawdown">全部回撤榜 →</button>
        </div>
        ${deepStocks
          .map(
            (s) => `<div class="dd-row" style="grid-template-columns:130px 1fr 70px 66px;" data-open-stock="${esc(s.symbol)}">
              <div><strong>${esc(s.symbol)}</strong> <span class="muted">${esc(s.name)}</span></div>
              <div class="dd-bar-track"><div class="dd-bar-fill" style="width:${Math.min(100, Math.abs(s.drawdown52w) * 1.8)}%;background:${s.drawdown52w <= -20 ? 'var(--down)' : 'var(--warn)'};"></div></div>
              <div class="down" style="font-weight:700;text-align:right;">${fmtPct(s.drawdown52w)}</div>
              <div class="${s.change1d >= 0 ? 'up' : 'down'}" style="text-align:right;">${fmtPct(s.change1d)}</div>
            </div>`
          )
          .join('')}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">近期高关注财报（未来交易日）</h2>
          <button class="chip" data-tab="earnings">完整日历 →</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>日期</th><th>代码</th><th>公司</th><th>预期EPS</th><th>关注分</th></tr></thead>
            <tbody>
              ${
                hotEarn.length
                  ? hotEarn
                      .map(
                        (e) => `<tr class="clickable" ${e.inWatchlist ? `data-open-stock="${esc(e.symbol)}"` : ''}>
                          <td>${esc(e.date)}</td>
                          <td><strong>${esc(e.symbol)}</strong></td>
                          <td>${esc(e.cnName || e.name)}</td>
                          <td>${esc(e.epsForecast)}</td>
                          <td><span class="badge badge-primary">${e.attentionScore}</span></td>
                        </tr>`
                      )
                      .join('')
                  : '<tr><td colspan="5" class="muted">未来几个交易日暂无高市值财报</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">最新美股快讯</h2>
          <button class="chip" data-tab="news">全部快讯 →</button>
        </div>
        <div class="news-list">
          ${latestNews
            .map(
              (n) => `<div style="padding:8px 0;border-bottom:1px solid var(--border);">
                <div style="display:flex;justify-content:space-between;gap:8px;font-size:11.5px;" class="muted">
                  <span class="badge">${esc(n.category)}</span>
                  <span>${esc(n.source)} · ${formatUtcToLocal(n.publishedAt)}</span>
                </div>
                <a class="news-title" style="margin:4px 0 2px;font-size:13px;" href="${esc(n.link)}" target="_blank" rel="noreferrer">${esc(n.title)}</a>
              </div>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderPanic() {
  const cnn = state.snap.cnnFearGreed || {};
  const wf = state.snap.wildfireSentiment || {};
  return `
    <div class="page-head">
      <div>
        <h1>恐慌仪表盘</h1>
        <p>CNN 官方 7 维情绪温度计 + Wildfire 透明公式自检分</p>
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:14px;">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">CNN 官方恐慌与贪婪指数</h2>
          <span class="badge">${cnn.ok ? '已同步' : '暂不可用'}</span>
        </div>
        ${renderFearGreedGaugeSVG(cnn.score, cnn.ratingZh, '0 极度恐慌 · 50 中性 · 100 极度贪婪')}
        <div class="grid-4" style="margin-top:12px;text-align:center;">
          <div style="background:var(--surface-soft);padding:8px;border-radius:8px;"><div class="muted" style="font-size:11px;">前日收盘</div><strong>${cnn.previousClose ?? '—'}</strong></div>
          <div style="background:var(--surface-soft);padding:8px;border-radius:8px;"><div class="muted" style="font-size:11px;">1 周前</div><strong>${cnn.previous1Week ?? '—'}</strong></div>
          <div style="background:var(--surface-soft);padding:8px;border-radius:8px;"><div class="muted" style="font-size:11px;">1 个月前</div><strong>${cnn.previous1Month ?? '—'}</strong></div>
          <div style="background:var(--surface-soft);padding:8px;border-radius:8px;"><div class="muted" style="font-size:11px;">1 年前</div><strong>${cnn.previous1Year ?? '—'}</strong></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Wildfire 自检恐慌分：${wf.score ?? '—'}（${esc(wf.label || '—')}）</h2>
        </div>
        <p class="muted" style="font-size:12px;margin-top:0;">${esc(wf.formula || '')}</p>
        ${(wf.components || [])
          .map(
            (c) => `<div class="indicator-row">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                <strong>${esc(c.name)}</strong>
                <span style="font-weight:700;color:${scoreColor(c.score)};">${c.score}</span>
              </div>
              <div class="dd-bar-track"><div class="dd-bar-fill" style="width:${c.score}%;background:${scoreColor(c.score)};"></div></div>
              <div class="muted" style="font-size:11.5px;margin-top:4px;">${esc(c.detail)}</div>
            </div>`
          )
          .join('')}
      </div>
    </div>

    <div class="card" style="margin-bottom:14px;">
      <div class="card-header">
        <h2 class="card-title">CNN 恐慌贪婪指数 · 近 90 天趋势</h2>
      </div>
      ${renderHistoryAreaSVG(cnn.history90d || [])}
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">CNN 官方 7 大分项拆解</h2>
      </div>
      ${(cnn.indicators || [])
        .map(
          (ind) => `<div class="indicator-row">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:4px;">
              <strong>${esc(ind.name)}</strong>
              <div>
                <span class="badge" style="color:${scoreColor(ind.score)};">${esc(ind.ratingZh)} · ${ind.score}</span>
              </div>
            </div>
            <div class="muted" style="font-size:12.5px;">${esc(ind.plain)}</div>
          </div>`
        )
        .join('')}
    </div>
  `;
}

function renderSentiment() {
  const b = state.snap.wildfireSentiment?.breadth || {};
  const validStocks = (state.snap.stocks || []).filter((x) => x.ok);
  const oversold = validStocks.filter((x) => x.rsi14 !== null && x.rsi14 < 35);
  const overbought = validStocks.filter((x) => x.rsi14 !== null && x.rsi14 > 70);
  const offense = ['XLK', 'SMH', 'XLY'].map(findSymbol).filter((x) => x?.ok);
  const defense = ['XLP', 'XLU', 'GC=F'].map(findSymbol).filter((x) => x?.ok);

  const bar = (label, pct, count, total) => `
    <div style="margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
        <strong>${label}</strong>
        <span>${count ?? 0}/${total ?? 0} 只 (${pct ?? 0}%)</span>
      </div>
      <div class="dd-bar-track" style="height:12px;"><div class="dd-bar-fill" style="width:${pct ?? 0}%;background:${(pct ?? 0) >= 50 ? 'var(--up)' : 'var(--down)'};"></div></div>
    </div>`;

  return `
    <div class="page-head">
      <div>
        <h1>市场情绪与宽度</h1>
        <p>均线站上率（看是不是只靠少数权重撑大盘）+ RSI 超买超卖温度</p>
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:14px;">
      <div class="card">
        <div class="card-header"><h2 class="card-title">均线市场宽度（12板块 + 34核心股）</h2></div>
        ${bar('站上 MA20（短期趋势）', b.pctMa20, b.aboveMa20, b.total20)}
        ${bar('站上 MA50（中期波段）', b.pctMa50, b.aboveMa50, b.total50)}
        ${bar('站上 MA200（牛熊年线）', b.pctMa200, b.aboveMa200, b.total200)}
      </div>

      <div class="card">
        <div class="card-header"><h2 class="card-title">RSI(14) 情绪温度分布（中位数：${b.medianRsi ?? '—'}）</h2></div>
        <div style="margin-bottom:12px;">
          <div style="font-weight:600;font-size:13px;margin-bottom:6px;" class="down">短期超卖（RSI &lt; 35，共 ${oversold.length} 只）</div>
          <div>${oversold.length ? oversold.map((s) => `<button class="ticker-pill" data-open-stock="${esc(s.symbol)}">${esc(s.symbol)} ${s.rsi14}</button>`).join('') : '<span class="muted">暂无</span>'}</div>
        </div>
        <div>
          <div style="font-weight:600;font-size:13px;margin-bottom:6px;" class="up">短期偏热（RSI &gt; 70，共 ${overbought.length} 只）</div>
          <div>${overbought.length ? overbought.map((s) => `<button class="ticker-pill" data-open-stock="${esc(s.symbol)}">${esc(s.symbol)} ${s.rsi14}</button>`).join('') : '<span class="muted">暂无</span>'}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h2 class="card-title">风险偏好对照：进攻板块 vs 防守避险</h2></div>
      <div class="grid-2">
        <div>
          <div class="muted" style="font-size:12px;margin-bottom:6px;">进攻成长方向</div>
          ${offense.map((x) => `<div class="dd-row" style="grid-template-columns:1fr 70px 70px;" data-open-stock="${esc(x.symbol)}"><strong>${esc(x.symbol)} · ${esc(x.name)}</strong><span class="${x.change1d >= 0 ? 'up' : 'down'}">${fmtPct(x.change1d)}</span><span class="${x.change5d >= 0 ? 'up' : 'down'}">5D ${fmtPct(x.change5d)}</span></div>`).join('')}
        </div>
        <div>
          <div class="muted" style="font-size:12px;margin-bottom:6px;">防守避险方向</div>
          ${defense.map((x) => `<div class="dd-row" style="grid-template-columns:1fr 70px 70px;" data-open-stock="${esc(x.symbol)}"><strong>${esc(x.code || x.symbol)} · ${esc(x.name)}</strong><span class="${x.change1d >= 0 ? 'up' : 'down'}">${fmtPct(x.change1d)}</span><span class="${x.change5d >= 0 ? 'up' : 'down'}">5D ${fmtPct(x.change5d)}</span></div>`).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderDrawdown() {
  const list = (state.drawdownScope === 'sectors' ? state.snap.sectors : state.snap.stocks).filter((x) => x.ok);
  const sorted = [...list].sort((a, b) => {
    if (state.drawdownSort === 'rsi14') return (a.rsi14 ?? 999) - (b.rsi14 ?? 999);
    return (a[state.drawdownSort] ?? 0) - (b[state.drawdownSort] ?? 0);
  });

  return `
    <div class="page-head">
      <div>
        <h1>板块与个股回撤榜</h1>
        <p>直观对比 12 大板块 ETF 与 34 只核心美股（含 SPCX / ANT / INTC）距高点打了几折</p>
      </div>
    </div>

    <div class="chip-bar" style="justify-content:space-between;align-items:center;">
      <div style="display:flex;gap:8px;">
        <button class="chip ${state.drawdownScope === 'sectors' ? 'active' : ''}" data-dd-scope="sectors">12 大板块 ETF</button>
        <button class="chip ${state.drawdownScope === 'stocks' ? 'active' : ''}" data-dd-scope="stocks">34 只核心美股</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="chip ${state.drawdownSort === 'drawdown52w' ? 'active' : ''}" data-dd-sort="drawdown52w">按高点回撤最深</button>
        <button class="chip ${state.drawdownSort === 'change5d' ? 'active' : ''}" data-dd-sort="change5d">按近5日跌幅</button>
        <button class="chip ${state.drawdownSort === 'change1d' ? 'active' : ''}" data-dd-sort="change1d">按今日涨跌</button>
        <button class="chip ${state.drawdownSort === 'rsi14' ? 'active' : ''}" data-dd-sort="rsi14">按 RSI 最低</button>
      </div>
    </div>

    <div class="card">
      ${sorted
        .map(
          (x) => `<div class="dd-row" data-open-stock="${esc(x.symbol)}">
            <div>
              <strong>${esc(x.symbol)}</strong> <span class="muted">${esc(x.name)}</span>
              ${x.isRecentIpo ? '<span class="badge badge-primary" style="margin-left:4px;">次新</span>' : ''}
            </div>
            <div class="dd-bar-track">
              <div class="dd-bar-fill" style="width:${Math.min(100, Math.abs(x.drawdown52w || 0) * 1.8)}%;background:${x.drawdown52w <= -20 ? 'var(--down)' : x.drawdown52w <= -10 ? 'var(--warn)' : 'var(--primary)'};"></div>
            </div>
            <div class="down" style="font-weight:700;text-align:right;">${fmtPct(x.drawdown52w)}</div>
            <div class="${x.change1d >= 0 ? 'up' : 'down'} hide-sm" style="text-align:right;">${fmtPct(x.change1d)}</div>
            <div class="muted hide-sm" style="text-align:right;">RSI ${x.rsi14 ?? '—'}</div>
          </div>`
        )
        .join('')}
    </div>
  `;
}

function renderHeatmap() {
  const isStocks = state.heatmapScope === 'stocks';
  const items = isStocks ? state.snap.stocks || [] : state.snap.sectors || [];
  const groupKey = isStocks ? 'sector' : 'category';
  return `
    <div class="page-head">
      <div>
        <h1>${isStocks ? '200 只热门美股热力图' : '50 只热门 ETF 热力图'}</h1>
        <p>Finviz 风格分组矩形热力图：按市值/权重等比例切分色块，点击任意标的查看详情</p>
      </div>
    </div>

    <div class="chip-bar" style="justify-content:space-between;align-items:center;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="chip ${isStocks ? 'active' : ''}" data-hm-scope="stocks">200 只核心美股</button>
        <button class="chip ${!isStocks ? 'active' : ''}" data-hm-scope="etfs">50 只热门 ETF</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="chip ${state.heatmapMode === 'change1d' ? 'active' : ''}" data-hm-mode="change1d">今日涨跌 (1D)</button>
        <button class="chip ${state.heatmapMode === 'change5d' ? 'active' : ''}" data-hm-mode="change5d">近 5 日 (5D)</button>
        <button class="chip ${state.heatmapMode === 'change20d' ? 'active' : ''}" data-hm-mode="change20d">近 20 日 (20D)</button>
        <button class="chip ${state.heatmapMode === 'drawdown52w' ? 'active' : ''}" data-hm-mode="drawdown52w">距高点回撤</button>
      </div>
    </div>

    <div class="card" style="padding:10px;">
      ${renderTreemapHTML(items, state.heatmapMode, groupKey)}
    </div>
  `;
}

function renderEarnings() {
  const e = state.snap.earnings || {};
  const q = state.earningsQuery.trim().toLowerCase();
  const filterFn = (row) => {
    if (state.earningsWatchOnly && !row.inWatchlist) return false;
    if (q && !`${row.symbol} ${row.name}`.toLowerCase().includes(q)) return false;
    return true;
  };
  const upcoming = (e.upcoming || []).filter(filterFn);
  const results = (e.recentResults || []).filter(filterFn);

  return `
    <div class="page-head">
      <div>
        <h1>财报日历与复盘</h1>
        <p>Nasdaq 公开财报日程 · 未来重点公司「盯三件事」与已发布 EPS 超预期复盘</p>
      </div>
    </div>

    <div class="chip-bar" style="justify-content:space-between;align-items:center;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="chip ${state.earningsMode === 'upcoming' ? 'active' : ''}" data-earn-mode="upcoming">即将发布 (${upcoming.length})</button>
        <button class="chip ${state.earningsMode === 'results' ? 'active' : ''}" data-earn-mode="results">近期结果复盘 (${results.length})</button>
        <button class="chip ${state.earningsWatchOnly ? 'active' : ''}" id="earnWatchBtn">仅看核心观测池</button>
      </div>
      <input class="inline-input" id="earnSearchInput" type="text" placeholder="搜代码或公司…" value="${esc(state.earningsQuery)}" />
    </div>

    ${
      state.earningsMode === 'upcoming'
        ? `<div class="stack-14">
            ${
              upcoming.length
                ? upcoming
                    .map(
                      (row) => `<div class="card">
                        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                          <div>
                            <strong style="font-size:15px;">${esc(row.symbol)}</strong>
                            <span style="font-weight:600;margin-left:6px;">${esc(row.name)}</span>
                            ${row.inWatchlist ? '<span class="badge badge-primary" style="margin-left:6px;">核心池</span>' : ''}
                          </div>
                          <div style="display:flex;gap:8px;align-items:center;">
                            <span class="badge">${esc(row.date)} · ${esc(row.time)}</span>
                            <span class="badge badge-warn">关注分 ${row.attentionScore}</span>
                          </div>
                        </div>
                        <div class="muted" style="font-size:12px;margin:6px 0 8px;">市值 ${esc(row.marketCapStr)} · 财季 ${esc(row.fiscalQuarter)} · 华尔街一致预期 EPS：<strong>${esc(row.epsForecast)}</strong> (${row.noOfEsts} 位分析师)</div>
                        <details>
                          <summary style="cursor:pointer;font-size:12.5px;color:var(--primary);font-weight:600;">展开财报「盯三件事」</summary>
                          <ul style="margin:8px 0 0;padding-left:18px;font-size:12.5px;color:var(--text-secondary);">
                            ${(row.focus3 || []).map((f) => `<li style="margin-bottom:3px;">${esc(f)}</li>`).join('')}
                          </ul>
                        </details>
                      </div>`
                    )
                    .join('')
                : '<div class="card muted">当前筛选条件下暂无即将发布的财报</div>'
            }
          </div>`
        : `<div class="card table-wrap">
            <table>
              <thead><tr><th>公布日</th><th>代码</th><th>公司</th><th>市值</th><th>实际EPS</th><th>预期EPS</th><th>超预期幅度</th><th>结论</th></tr></thead>
              <tbody>
                ${
                  results.length
                    ? results
                        .map(
                          (r) => `<tr class="${r.inWatchlist ? 'clickable' : ''}" ${r.inWatchlist ? `data-open-stock="${esc(r.symbol)}"` : ''}>
                            <td>${esc(r.date)}</td>
                            <td><strong>${esc(r.symbol)}</strong></td>
                            <td>${esc(r.name)}</td>
                            <td>${esc(r.marketCapStr)}</td>
                            <td><strong>${esc(r.epsActual)}</strong></td>
                            <td>${esc(r.epsForecast)}</td>
                            <td class="${(r.surprisePct ?? 0) >= 0 ? 'up' : 'down'}">${r.surprisePct !== null ? fmtPct(r.surprisePct) : '—'}</td>
                            <td><span class="badge ${r.verdict === '超预期' ? 'badge-up' : r.verdict === '不及预期' ? 'badge-down' : ''}">${esc(r.verdict)}</span></td>
                          </tr>`
                        )
                        .join('')
                    : '<tr><td colspan="8" class="muted">暂无匹配的已发布财报结果</td></tr>'
                }
              </tbody>
            </table>
          </div>`
    }
  `;
}

function renderScreener() {
  const stocks = (state.snap.stocks || []).filter((x) => x.ok);
  const sectors = ['ALL', ...new Set(stocks.map((x) => x.sector).filter(Boolean))];
  const q = state.screenerQuery.trim().toLowerCase();

  const filtered = stocks.filter((s) => {
    if (state.screenerSector !== 'ALL' && s.sector !== state.screenerSector) return false;
    if (q && !`${s.symbol} ${s.name} ${s.chain}`.toLowerCase().includes(q)) return false;
    if (state.screenerPreset === 'deep') return s.drawdown52w <= -20;
    if (state.screenerPreset === 'oversold') return s.rsi14 !== null && s.rsi14 < 35;
    if (state.screenerPreset === 'below200') return s.distMa200 !== null && s.distMa200 < 0;
    if (state.screenerPreset === 'ai') return /算力|大模型|芯片|光刻|存储|服务器|航天/.test(s.chain || '');
    return true;
  });

  return `
    <div class="page-head">
      <div>
        <h1>美股筛选器</h1>
        <p>基于 34 只核心美股实时指标多条件过滤，点击行打开详情</p>
      </div>
    </div>

    <div class="chip-bar" style="justify-content:space-between;align-items:center;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="chip ${state.screenerPreset === 'all' ? 'active' : ''}" data-sc-preset="all">全部 (${stocks.length})</button>
        <button class="chip ${state.screenerPreset === 'deep' ? 'active' : ''}" data-sc-preset="deep">深跌打折 (≤-20%)</button>
        <button class="chip ${state.screenerPreset === 'oversold' ? 'active' : ''}" data-sc-preset="oversold">短期超卖 (RSI&lt;35)</button>
        <button class="chip ${state.screenerPreset === 'below200' ? 'active' : ''}" data-sc-preset="below200">跌破年线 (&lt;MA200)</button>
        <button class="chip ${state.screenerPreset === 'ai' ? 'active' : ''}" data-sc-preset="ai">AI与前沿科技</button>
      </div>
      <div style="display:flex;gap:8px;">
        <select class="inline-input" id="scSectorSelect">
          ${sectors.map((sec) => `<option value="${esc(sec)}" ${state.screenerSector === sec ? 'selected' : ''}>${sec === 'ALL' ? '全部板块' : esc(sec)}</option>`).join('')}
        </select>
        <input class="inline-input" id="scSearchInput" type="text" placeholder="代码 / 名称…" value="${esc(state.screenerQuery)}" />
      </div>
    </div>

    <div class="card table-wrap">
      <table>
        <thead><tr><th>代码</th><th>名称</th><th>赛道</th><th>现价</th><th>今日</th><th>近5日</th><th>高点回撤</th><th>RSI(14)</th><th>距MA200</th></tr></thead>
        <tbody>
          ${
            filtered.length
              ? filtered
                  .map(
                    (s) => `<tr class="clickable" data-open-stock="${esc(s.symbol)}">
                      <td><strong>${esc(s.symbol)}</strong></td>
                      <td>${esc(s.name)}</td>
                      <td class="muted">${esc(s.chain)}</td>
                      <td>$${s.price}</td>
                      <td class="${s.change1d >= 0 ? 'up' : 'down'}">${fmtPct(s.change1d)}</td>
                      <td class="${s.change5d >= 0 ? 'up' : 'down'}">${fmtPct(s.change5d)}</td>
                      <td class="down"><strong>${fmtPct(s.drawdown52w)}</strong></td>
                      <td>${s.rsi14 ?? '—'}</td>
                      <td class="${s.distMa200 === null ? 'muted' : s.distMa200 >= 0 ? 'up' : 'down'}">${s.distMa200 !== null ? fmtPct(s.distMa200) : '次新'}</td>
                    </tr>`
                  )
                  .join('')
              : '<tr><td colspan="9" class="muted">没有符合当前条件的标的</td></tr>'
          }
        </tbody>
      </table>
    </div>
  `;
}

function renderLevels() {
  const rows = [...(state.snap.indices || []), ...(state.snap.stocks || [])].filter((x) => x.ok);
  return `
    <div class="page-head">
      <div>
        <h1>关键点位与均线位置</h1>
        <p>52 周高低区间位置 + MA20 / MA50 / MA200 支撑阻力偏离度</p>
      </div>
    </div>
    <div class="card table-wrap">
      <table>
        <thead><tr><th>代码</th><th>名称</th><th>现价</th><th>52周位置</th><th>52W低 / 高</th><th>距MA20</th><th>距MA50</th><th>距MA200</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (r) => `<tr class="clickable" data-open-stock="${esc(r.symbol)}">
                <td><strong>${esc(r.code || r.symbol)}</strong></td>
                <td>${esc(r.name)}</td>
                <td><strong>${fmtPrice(r.price, r.unit)}</strong></td>
                <td>
                  <div class="range-bar"><div class="range-dot" style="left:${Math.max(4, Math.min(96, r.rangePos52w ?? 50))}%;"></div></div>
                  <span class="muted" style="font-size:11.5px;margin-left:6px;">${r.rangePos52w ?? '—'}%</span>
                </td>
                <td class="muted">${fmtPrice(r.low52w, r.unit)} ~ ${fmtPrice(r.high52w, r.unit)}</td>
                <td class="${r.distMa20 === null ? 'muted' : r.distMa20 >= 0 ? 'up' : 'down'}">${r.distMa20 !== null ? fmtPct(r.distMa20) : '—'}</td>
                <td class="${r.distMa50 === null ? 'muted' : r.distMa50 >= 0 ? 'up' : 'down'}">${r.distMa50 !== null ? fmtPct(r.distMa50) : '次新'}</td>
                <td class="${r.distMa200 === null ? 'muted' : r.distMa200 >= 0 ? 'up' : 'down'}">${r.distMa200 !== null ? fmtPct(r.distMa200) : '次新'}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderChain() {
  return `
    <div class="page-head">
      <div>
        <h1>AI 与前沿科技产业链全景</h1>
        <p>从算力芯片、晶圆存储、电力基建到大模型（ANT）与商业航天（SPCX），挂接实时涨跌与回撤</p>
      </div>
    </div>
    <div class="stack-14">
      ${SUPPLY_CHAINS.map(
        (layer) => `<div class="card">
          <div style="font-weight:700;font-size:15px;">${esc(layer.layer)}</div>
          <div class="muted" style="font-size:12.5px;margin-top:2px;">${esc(layer.desc)}</div>
          <div class="chain-pills">
            ${layer.tickers
              .map((sym) => {
                const s = findSymbol(sym);
                if (!s || !s.ok) return `<div class="chain-node"><strong>${esc(sym)}</strong></div>`;
                return `<div class="chain-node" data-open-stock="${esc(s.symbol)}">
                  <div>
                    <div style="font-weight:700;">${esc(s.symbol)} <span class="muted" style="font-weight:500;">${esc(s.name)}</span></div>
                    <div class="muted" style="font-size:11.5px;">$${s.price} · 回撤 <span class="down">${fmtPct(s.drawdown52w)}</span></div>
                  </div>
                  <div class="${s.change1d >= 0 ? 'up' : 'down'}" style="margin-left:auto;font-weight:700;">${fmtPct(s.change1d)}</div>
                </div>`;
              })
              .join('')}
          </div>
        </div>`
      ).join('')}
    </div>
  `;
}

function renderNews() {
  const all = state.snap.news?.items || [];
  const cats = ['全部', ...new Set(all.map((x) => x.category))];
  const q = state.newsQuery.trim().toLowerCase();
  const list = all.filter((n) => {
    if (state.newsCategory !== '全部' && n.category !== state.newsCategory) return false;
    if (q && !`${n.title} ${n.description} ${n.tickers.join(' ')}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return `
    <div class="page-head">
      <div>
        <h1>美股实时快讯</h1>
        <p>聚合 CNBC 与 Google News 美股要闻，自动提取文内代码与大白话脉络提示</p>
      </div>
    </div>

    <div class="chip-bar" style="justify-content:space-between;align-items:center;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${cats
          .map((c) => {
            const cnt = c === '全部' ? all.length : all.filter((x) => x.category === c).length;
            return `<button class="chip ${state.newsCategory === c ? 'active' : ''}" data-news-cat="${esc(c)}">${esc(c)} (${cnt})</button>`;
          })
          .join('')}
      </div>
      <input class="inline-input" id="newsSearchInput" type="text" placeholder="搜快讯关键词或代码…" value="${esc(state.newsQuery)}" />
    </div>

    <div class="news-list">
      ${
        list.length
          ? list
              .map(
                (n) => `<div class="news-item">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                    <div>
                      <span class="badge badge-primary">${esc(n.category)}</span>
                      ${(n.tickers || []).map((t) => `<button class="ticker-pill" data-open-stock="${esc(t)}">$${esc(t)}</button>`).join('')}
                    </div>
                    <span class="muted" style="font-size:12px;">${esc(n.source)} · ${formatUtcToLocal(n.publishedAt)}</span>
                  </div>
                  <a class="news-title" href="${esc(n.link)}" target="_blank" rel="noreferrer">${esc(n.title)} ↗</a>
                  <div class="news-cue">💡 ${esc(n.plainCue)}</div>
                </div>`
              )
              .join('')
          : '<div class="card muted">没有匹配的快讯，换个关键词试试。</div>'
      }
    </div>
  `;
}

function renderTimeline() {
  const byDay = new Map();
  for (const n of state.snap.news?.items || []) {
    const d = n.date || '近期';
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push({ kind: 'news', title: n.title, sub: `${n.category} · ${n.source}`, link: n.link, tickers: n.tickers || [] });
  }
  for (const r of (state.snap.earnings?.recentResults || []).slice(0, 12)) {
    const d = r.date || '近期';
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push({
      kind: 'earn',
      title: `${r.symbol} (${r.name}) 财报：实际 EPS ${r.epsActual} vs 预期 ${r.epsForecast}`,
      sub: `财报复盘 · ${r.verdict}${r.surprisePct !== null ? ` (${fmtPct(r.surprisePct)})` : ''}`,
      symbol: r.inWatchlist ? r.symbol : null
    });
  }

  const dates = [...byDay.keys()].sort((a, b) => b.localeCompare(a));
  return `
    <div class="page-head">
      <div>
        <h1>市场热点时间线</h1>
        <p>按交易日串联美股重要催化事件与已披露财报结果</p>
      </div>
    </div>
    <div class="card">
      ${dates
        .map(
          (d) => `<div class="tl-day">
            <div class="tl-date-head">📅 ${esc(d)}</div>
            <div class="tl-items">
              ${byDay
                .get(d)
                .slice(0, 8)
                .map(
                  (ev) => `<div style="padding:8px 12px;border-radius:10px;background:var(--surface-soft);">
                    <div class="muted" style="font-size:11.5px;margin-bottom:3px;">${esc(ev.sub)}</div>
                    ${
                      ev.link
                        ? `<a href="${esc(ev.link)}" target="_blank" rel="noreferrer" style="font-weight:600;color:var(--text);">${esc(ev.title)} ↗</a>`
                        : `<div style="font-weight:600;" ${ev.symbol ? `class="clickable" data-open-stock="${esc(ev.symbol)}"` : ''}>${esc(ev.title)}</div>`
                    }
                  </div>`
                )
                .join('')}
            </div>
          </div>`
        )
        .join('')}
    </div>
  `;
}

function renderGlossary() {
  const cats = ['全部', ...new Set(GLOSSARY_TERMS.map((x) => x.cat))];
  const q = state.glossaryQuery.trim().toLowerCase();
  const list = GLOSSARY_TERMS.filter((g) => {
    if (state.glossaryCategory !== '全部' && g.cat !== state.glossaryCategory) return false;
    if (q && !`${g.term} ${g.en} ${g.plain} ${g.example}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return `
    <div class="page-head">
      <div>
        <h1>大白话美股术语词典</h1>
        <p>用生活里的例子讲清楚 VIX、回撤、CapEx、RPO 等高频投研概念</p>
      </div>
    </div>

    <div class="chip-bar" style="justify-content:space-between;align-items:center;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${cats.map((c) => `<button class="chip ${state.glossaryCategory === c ? 'active' : ''}" data-gl-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <input class="inline-input" id="glSearchInput" type="text" placeholder="搜术语或英文缩写…" value="${esc(state.glossaryQuery)}" />
    </div>

    <div class="grid-2">
      ${list
        .map(
          (g) => `<div class="glossary-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-size:15px;">${esc(g.term)}</strong>
              <span class="badge">${esc(g.cat)}</span>
            </div>
            <div class="muted" style="font-size:12px;">${esc(g.en)}</div>
            <div style="font-size:13.5px;">${esc(g.plain)}</div>
            <div class="glossary-example"><strong>生活例子：</strong>${esc(g.example)}</div>
          </div>`
        )
        .join('')}
    </div>
  `;
}

function renderCurrentView() {
  if (!state.snap) return;
  const app = $('#appView');
  const map = {
    overview: renderOverview,
    panic: renderPanic,
    sentiment: renderSentiment,
    drawdown: renderDrawdown,
    heatmap: renderHeatmap,
    earnings: renderEarnings,
    screener: renderScreener,
    levels: renderLevels,
    chain: renderChain,
    news: renderNews,
    timeline: renderTimeline,
    glossary: renderGlossary
  };
  app.innerHTML = (map[state.activeTab] || renderOverview)();
  bindDynamicEvents();
}

function bindDynamicEvents() {
  document.querySelectorAll('[data-open-stock]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openStockModal(el.getAttribute('data-open-stock'));
    });
  });

  document.querySelectorAll('[data-tab]').forEach((el) => {
    el.addEventListener('click', () => switchTab(el.getAttribute('data-tab')));
  });

  document.querySelectorAll('[data-dd-scope]').forEach((el) => {
    el.addEventListener('click', () => {
      state.drawdownScope = el.getAttribute('data-dd-scope');
      renderCurrentView();
    });
  });

  document.querySelectorAll('[data-dd-sort]').forEach((el) => {
    el.addEventListener('click', () => {
      state.drawdownSort = el.getAttribute('data-dd-sort');
      renderCurrentView();
    });
  });

  document.querySelectorAll('[data-hm-scope]').forEach((el) => {
    el.addEventListener('click', () => {
      state.heatmapScope = el.getAttribute('data-hm-scope');
      renderCurrentView();
    });
  });

  document.querySelectorAll('[data-hm-mode]').forEach((el) => {
    el.addEventListener('click', () => {
      state.heatmapMode = el.getAttribute('data-hm-mode');
      renderCurrentView();
    });
  });

  document.querySelectorAll('[data-earn-mode]').forEach((el) => {
    el.addEventListener('click', () => {
      state.earningsMode = el.getAttribute('data-earn-mode');
      renderCurrentView();
    });
  });

  $('#earnWatchBtn')?.addEventListener('click', () => {
    state.earningsWatchOnly = !state.earningsWatchOnly;
    renderCurrentView();
  });

  $('#earnSearchInput')?.addEventListener('input', (e) => {
    state.earningsQuery = e.target.value;
    renderCurrentView();
    const inp = $('#earnSearchInput');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  document.querySelectorAll('[data-sc-preset]').forEach((el) => {
    el.addEventListener('click', () => {
      state.screenerPreset = el.getAttribute('data-sc-preset');
      renderCurrentView();
    });
  });

  $('#scSectorSelect')?.addEventListener('change', (e) => {
    state.screenerSector = e.target.value;
    renderCurrentView();
  });

  $('#scSearchInput')?.addEventListener('input', (e) => {
    state.screenerQuery = e.target.value;
    renderCurrentView();
    const inp = $('#scSearchInput');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  document.querySelectorAll('[data-news-cat]').forEach((el) => {
    el.addEventListener('click', () => {
      state.newsCategory = el.getAttribute('data-news-cat');
      renderCurrentView();
    });
  });

  $('#newsSearchInput')?.addEventListener('input', (e) => {
    state.newsQuery = e.target.value;
    renderCurrentView();
    const inp = $('#newsSearchInput');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  document.querySelectorAll('[data-gl-cat]').forEach((el) => {
    el.addEventListener('click', () => {
      state.glossaryCategory = el.getAttribute('data-gl-cat');
      renderCurrentView();
    });
  });

  $('#glSearchInput')?.addEventListener('input', (e) => {
    state.glossaryQuery = e.target.value;
    renderCurrentView();
    const inp = $('#glSearchInput');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
}

function updateStatusStrip() {
  const s = state.snap;
  if (!s) return;
  const q = s.sources?.quotes || {};
  const fg = s.cnnFearGreed || {};
  const e = s.sources?.earnings || {};
  const n = s.sources?.news || {};
  $('#statusStrip').innerHTML = `
    <div><span class="status-dot"></span>快照更新于 <strong>${formatUtcToLocal(s.generatedAt)}</strong> · 行情 <strong>${q.count ?? 0}/${q.total ?? 54}</strong> · CNN恐慌 <strong>${fg.ok ? fg.score : '—'}</strong> · 财报 <strong>${e.upcomingCount ?? 0}+${e.resultsCount ?? 0}</strong> · 快讯 <strong>${n.count ?? 0}</strong> 条</div>
    <div style="display:flex;gap:12px;align-items:center;">
      <span>${state.localServer ? '本地实时模式' : '静态分享模式'}</span>
      <a href="./static-snapshot.html" target="_blank">紧急静态快照 ↗</a>
    </div>
  `;
}

async function loadSnapshot() {
  const res = await fetch('./data/market-snapshot.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  state.snap = await res.json();
  updateStatusStrip();
  renderCurrentView();
}

async function detectLocalServer() {
  try {
    const res = await fetch('./api/health', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.ok && data.mode === 'local-server') {
      state.localServer = true;
      $('#refreshBtn').style.display = 'inline-flex';
      updateStatusStrip();
    }
  } catch {
    // 静态托管环境下无 /api/health，保持隐藏刷新按钮
  }
}

async function init() {
  initTheme();

  const hashTab = location.hash.replace('#', '').trim();
  if (NAV_ITEMS.some((x) => x.id === hashTab)) state.activeTab = hashTab;
  renderNav();

  $('#brandHomeBtn').addEventListener('click', () => switchTab('overview'));
  $('#openMenuBtn').addEventListener('click', openAllMenu);
  $('#closeMenuBtn').addEventListener('click', closeAllMenu);
  $('#themeToggleBtn').addEventListener('click', toggleTheme);

  $('#allMenuModal').addEventListener('click', (e) => {
    if (e.target === $('#allMenuModal')) closeAllMenu();
  });
  $('#stockModal').addEventListener('click', (e) => {
    if (e.target === $('#stockModal')) closeStockModal();
  });

  // Search inputs
  const topInput = $('#topSearchInput');
  const topDrop = $('#topSearchDropdown');
  topInput.addEventListener('input', () => renderSearchBox(topInput, topDrop));
  topInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const hits = queryMatches(topInput.value);
      if (hits.length) {
        executeHit(hits[0]);
        topDrop.style.display = 'none';
        topDrop.classList.remove('open');
        topInput.value = '';
      }
    }
  });

  const sheetInput = $('#sheetSearchInput');
  const sheetBox = $('#sheetSearchResults');
  sheetInput.addEventListener('input', () => renderSearchBox(sheetInput, sheetBox));
  sheetInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const hits = queryMatches(sheetInput.value);
      if (hits.length) {
        executeHit(hits[0]);
        sheetBox.style.display = 'none';
        sheetInput.value = '';
      }
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.topbar-search')) {
      topDrop.style.display = 'none';
      topDrop.classList.remove('open');
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (window.innerWidth <= 640) openAllMenu();
      else topInput.focus();
    } else if (e.key === 'Escape') {
      closeAllMenu();
      closeStockModal();
      topDrop.style.display = 'none';
      topDrop.classList.remove('open');
    }
  });

  $('#refreshBtn').addEventListener('click', async () => {
    const btn = $('#refreshBtn');
    const txt = $('#refreshBtnText');
    btn.disabled = true;
    txt.textContent = '拉取中…';
    try {
      const res = await fetch('./api/refresh', { method: 'POST' });
      if (res.ok) {
        state.snap = await res.json();
        updateStatusStrip();
        renderCurrentView();
      }
    } finally {
      btn.disabled = false;
      txt.textContent = '刷新行情';
    }
  });

  try {
    await loadSnapshot();
    detectLocalServer();
  } catch (err) {
    $('#appView').innerHTML = `<div class="card"><strong>加载快照失败</strong><p class="muted">${esc(err.message)} — 请先运行 <code>npm run update</code>。</p></div>`;
  }
}

init();
