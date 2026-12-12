import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'public', 'data', 'market-snapshot.json');
const OUT_PATH = path.join(ROOT, 'public', 'static-snapshot.html');

function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtPct(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  const sign = v > 0 ? '+' : '';
  return `${sign}${v.toFixed(2)}%`;
}

export async function buildStaticSnapshot(snapshotInput = null) {
  const snap = snapshotInput || JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  const sectorsSorted = [...(snap.sectors || [])].filter((x) => x.ok).sort((a, b) => a.drawdown52w - b.drawdown52w);
  const stocksSorted = [...(snap.stocks || [])].filter((x) => x.ok).sort((a, b) => a.drawdown52w - b.drawdown52w);
  const cnn = snap.cnnFearGreed || {};
  const wf = snap.wildfireSentiment || {};

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="snapshot-generated" content="${esc(snap.generatedAt)}" />
  <title>Wildfire Pulse · 紧急静态快照｜美股恐慌、回撤与财报</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #0f1420; color: #e8ecf4; font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; line-height: 1.65; font-size: 14px; }
    a { color: #7cc4ff; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .topnav { position: sticky; top: 0; z-index: 20; background: rgba(15,20,32,.92); backdrop-filter: blur(8px); border-bottom: 1px solid #26314a; padding: 10px 16px; display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; }
    .brand { font-weight: 700; color: #fff; margin-right: 8px; }
    .wrap { max-width: 880px; margin: 0 auto; padding: 20px 16px 60px; }
    .notice { background: #2a2118; border: 1px solid #8a6d3b; color: #f3d9a4; padding: 12px 14px; border-radius: 10px; margin-bottom: 20px; }
    h1 { font-size: 23px; margin: 0 0 12px; }
    h2 { font-size: 18px; margin: 28px 0 12px; padding-left: 10px; border-left: 4px solid #e5484d; }
    .card { background: #171e2e; border: 1px solid #26314a; border-radius: 10px; padding: 14px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; background: #171e2e; border: 1px solid #26314a; border-radius: 10px; overflow: hidden; margin-bottom: 14px; }
    th, td { padding: 9px 10px; border-bottom: 1px solid #222c42; text-align: left; }
    th { color: #9aa7bd; font-weight: 600; background: #121826; }
    .up { color: #34d399; }
    .down { color: #f87171; }
    .muted { color: #9aa7bd; font-size: 12px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; }
    .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; background: #222c42; color: #cbd5e1; margin-right: 6px; }
    .foot { margin-top: 36px; padding-top: 16px; border-top: 1px solid #26314a; color: #9aa7bd; font-size: 12px; }
  </style>
</head>
<body>
  <nav class="topnav">
    <span class="brand">🔥 Wildfire Pulse · 紧急静态版</span>
    <a href="#indices">大盘与恐慌</a>
    <a href="#sectors">板块回撤</a>
    <a href="#stocks">个股深跌榜</a>
    <a href="#earnings">财报日历</a>
    <a href="#results">财报复盘</a>
    <a href="#news">最新快讯</a>
    <a href="./" style="margin-left:auto;color:#f3d9a4;">返回交互主站 →</a>
  </nav>
  <main class="wrap">
    <h1>Wildfire Pulse（野火看盘）· 零依赖静态快照</h1>
    <div class="notice">
      本页由数据管道在 <strong>${esc(snap.generatedAt)}</strong> 自动编译，不依赖任何外部 JS/CSS/API，弱网或离线状态下仍可秒开阅读。只摆公开事实，不构成任何投资建议。
    </div>

    <h2 id="indices">大盘基准与恐慌水位</h2>
    <div class="card">
      <div><strong>CNN 恐慌贪婪指数：</strong>${cnn.ok ? `${cnn.score}（${esc(cnn.ratingZh)}）` : '暂不可用'} &nbsp;|&nbsp; <strong>Wildfire 自检恐慌分：</strong>${wf.score ?? '—'}（${esc(wf.label || '—')}）</div>
      <div class="muted" style="margin-top:4px;">${esc(wf.formula || '')}</div>
    </div>
    <div class="grid">
      ${(snap.indices || [])
        .filter((x) => x.ok)
        .map(
          (x) => `<div class="card" style="margin:0;">
            <div class="muted">${esc(x.code)} · ${esc(x.name)}</div>
            <div style="font-size:20px;font-weight:700;margin:4px 0;">${x.price}</div>
            <div class="${x.change1d >= 0 ? 'up' : 'down'}">日涨跌 ${fmtPct(x.change1d)} · 52周回撤 ${fmtPct(x.drawdown52w)}</div>
          </div>`
        )
        .join('')}
    </div>

    <h2 id="sectors">12 大美股板块 ETF 回撤榜（按距 52 周高点排序）</h2>
    <table>
      <thead><tr><th>代码</th><th>板块</th><th>现价</th><th>今日</th><th>近5日</th><th>距52周高点</th><th>RSI(14)</th></tr></thead>
      <tbody>
        ${sectorsSorted
          .map(
            (s) => `<tr>
              <td><strong>${esc(s.symbol)}</strong></td>
              <td>${esc(s.name)}</td>
              <td>$${s.price}</td>
              <td class="${s.change1d >= 0 ? 'up' : 'down'}">${fmtPct(s.change1d)}</td>
              <td class="${s.change5d >= 0 ? 'up' : 'down'}">${fmtPct(s.change5d)}</td>
              <td class="down"><strong>${fmtPct(s.drawdown52w)}</strong></td>
              <td>${s.rsi14 ?? '—'}</td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h2 id="stocks">核心 34 股回撤最深前 15 只（含 SPCX / ANT / INTC）</h2>
    <table>
      <thead><tr><th>代码</th><th>名称</th><th>赛道</th><th>现价</th><th>今日</th><th>距高点回撤</th><th>距MA200</th></tr></thead>
      <tbody>
        ${stocksSorted
          .slice(0, 15)
          .map(
            (s) => `<tr>
              <td><strong>${esc(s.symbol)}</strong></td>
              <td>${esc(s.name)}</td>
              <td class="muted">${esc(s.chain)}</td>
              <td>$${s.price}</td>
              <td class="${s.change1d >= 0 ? 'up' : 'down'}">${fmtPct(s.change1d)}</td>
              <td class="down"><strong>${fmtPct(s.drawdown52w)}</strong></td>
              <td class="${(s.distMa200 ?? 0) >= 0 ? 'up' : 'down'}">${s.distMa200 !== null ? fmtPct(s.distMa200) : '次新'}</td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h2 id="earnings">近期重点财报日历（未来交易日）</h2>
    <table>
      <thead><tr><th>日期</th><th>代码</th><th>公司</th><th>时段</th><th>市值</th><th>预期EPS</th><th>关注分</th></tr></thead>
      <tbody>
        ${(snap.earnings?.upcoming || [])
          .slice(0, 15)
          .map(
            (e) => `<tr>
              <td>${esc(e.date)}</td>
              <td><strong>${esc(e.symbol)}</strong></td>
              <td>${esc(e.name)}</td>
              <td>${esc(e.time)}</td>
              <td>${esc(e.marketCapStr)}</td>
              <td>${esc(e.epsForecast)}</td>
              <td>${e.attentionScore}</td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h2 id="results">近期财报结果复盘（已公布）</h2>
    <table>
      <thead><tr><th>日期</th><th>代码</th><th>公司</th><th>实际EPS</th><th>预期EPS</th><th>超预期幅度</th><th>结论</th></tr></thead>
      <tbody>
        ${(snap.earnings?.recentResults || [])
          .slice(0, 12)
          .map(
            (e) => `<tr>
              <td>${esc(e.date)}</td>
              <td><strong>${esc(e.symbol)}</strong></td>
              <td>${esc(e.name)}</td>
              <td>${esc(e.epsActual)}</td>
              <td>${esc(e.epsForecast)}</td>
              <td class="${(e.surprisePct ?? 0) >= 0 ? 'up' : 'down'}">${e.surprisePct !== null ? fmtPct(e.surprisePct) : '—'}</td>
              <td>${esc(e.verdict)}</td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h2 id="news">最新美股快讯（前 20 条）</h2>
    ${(snap.news?.items || [])
      .slice(0, 20)
      .map(
        (n) => `<div class="card">
          <div><span class="pill">${esc(n.category)}</span><span class="muted">${esc(n.source)} · ${esc(n.publishedAt.slice(0, 16).replace('T', ' '))} UTC</span></div>
          <div style="margin:6px 0 4px;font-weight:600;"><a href="${esc(n.link)}" target="_blank" rel="noreferrer">${esc(n.title)}</a></div>
          <div class="muted">${esc(n.plainCue)}</div>
        </div>`
      )
      .join('')}

    <div class="foot">
      Wildfire Pulse（野火看盘）美股投研台 · 数据来源：Yahoo Finance / CNN Fear &amp; Greed / Nasdaq Calendar / CNBC &amp; Google News RSS。
    </div>
  </main>
</body>
</html>`;

  await fs.writeFile(OUT_PATH, html, 'utf8');
  console.log(`[Wildfire Pulse] 已编译紧急静态快照 -> ${OUT_PATH}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildStaticSnapshot().catch((err) => {
    console.error('[Wildfire Pulse] 编译静态快照失败:', err);
    process.exit(1);
  });
}
