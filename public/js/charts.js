// 零依赖 SVG 图表组件：Sparkline、恐慌贪婪半圆表盘、90日历史曲线、加权板块热力图

export function fmtPct(v, digits = 2) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  const sign = v > 0 ? '+' : '';
  return `${sign}${Number(v).toFixed(digits)}%`;
}

export function fmtPrice(v, unit = 'usd') {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  if (unit === 'pct') return `${Number(v).toFixed(2)}%`;
  if (unit === 'vix' || unit === 'pts') return Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function renderSparklineSVG(points = [], isUp = true, width = 92, height = 28) {
  if (!points || points.length < 2) return '';
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const pad = 2;
  const coords = points.map((v, i) => {
    const x = pad + (i / (points.length - 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const stroke = isUp ? '#059669' : '#dc2626';
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" aria-hidden="true">
    <polyline points="${coords.join(' ')}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </svg>`;
}

export function scoreColor(score) {
  if (score === null || score === undefined) return '#64748b';
  if (score < 25) return '#dc2626';
  if (score < 45) return '#ea580c';
  if (score <= 55) return '#ca8a04';
  if (score <= 75) return '#16a34a';
  return '#059669';
}

export function renderFearGreedGaugeSVG(score = 50, ratingZh = '中性', subtitle = 'CNN 官方情绪') {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const cx = 150;
  const cy = 136;
  const r = 104;

  const polar = (deg, rad = r) => {
    const rads = (deg * Math.PI) / 180;
    return [cx + rad * Math.cos(rads), cy + rad * Math.sin(rads)];
  };

  const arcPath = (startPct, endPct) => {
    const a1 = 180 + (startPct / 100) * 180;
    const a2 = 180 + (endPct / 100) * 180;
    const [x1, y1] = polar(a1);
    const [x2, y2] = polar(a2);
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  const needleDeg = 180 + (s / 100) * 180;
  const [nx, ny] = polar(needleDeg, r - 18);
  const color = scoreColor(s);

  return `<svg viewBox="0 0 300 175" width="100%" style="max-width:320px;display:block;margin:0 auto;">
    <path d="${arcPath(0, 24.5)}" stroke="#dc2626" stroke-width="18" fill="none" opacity="0.88" />
    <path d="${arcPath(25.5, 44.5)}" stroke="#f97316" stroke-width="18" fill="none" opacity="0.88" />
    <path d="${arcPath(45.5, 54.5)}" stroke="#eab308" stroke-width="18" fill="none" opacity="0.88" />
    <path d="${arcPath(55.5, 74.5)}" stroke="#22c55e" stroke-width="18" fill="none" opacity="0.88" />
    <path d="${arcPath(75.5, 100)}" stroke="#059669" stroke-width="18" fill="none" opacity="0.88" />

    <text x="34" y="154" font-size="10" fill="var(--text-muted)" text-anchor="middle">极度恐慌</text>
    <text x="150" y="20" font-size="10" fill="var(--text-muted)" text-anchor="middle">中性 50</text>
    <text x="266" y="154" font-size="10" fill="var(--text-muted)" text-anchor="middle">极度贪婪</text>

    <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="var(--text)" stroke-width="3.2" stroke-linecap="round" />
    <circle cx="${cx}" cy="${cy}" r="6.5" fill="${color}" stroke="var(--surface)" stroke-width="2.5" />

    <text x="${cx}" y="${cy - 26}" font-size="34" font-weight="800" fill="${color}" text-anchor="middle">${s.toFixed(1)}</text>
    <text x="${cx}" y="${cy - 8}" font-size="13" font-weight="700" fill="var(--text)" text-anchor="middle">${ratingZh}</text>
    <text x="${cx}" y="166" font-size="11" fill="var(--text-muted)" text-anchor="middle">${subtitle}</text>
  </svg>`;
}

export function renderHistoryAreaSVG(history = []) {
  if (!history || history.length < 2) {
    return '<div class="muted" style="padding:20px;text-align:center;">暂无历史趋势数据</div>';
  }
  const w = 640;
  const h = 190;
  const padL = 34;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const yOf = (val) => padT + ((100 - val) / 100) * plotH;
  const xOf = (idx) => padL + (idx / (history.length - 1)) * plotW;

  const pts = history.map((pt, i) => `${xOf(i).toFixed(1)},${yOf(pt.score).toFixed(1)}`);
  const area = `${padL},${yOf(0).toFixed(1)} ${pts.join(' ')} ${xOf(history.length - 1).toFixed(1)},${yOf(0).toFixed(1)}`;
  const last = history[history.length - 1];
  const stroke = scoreColor(last.score);

  const firstDate = history[0].date;
  const midDate = history[Math.floor(history.length / 2)].date;
  const lastDate = last.date;

  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;">
    <rect x="${padL}" y="${yOf(25).toFixed(1)}" width="${plotW}" height="${(yOf(0) - yOf(25)).toFixed(1)}" fill="rgba(220,38,38,0.07)" />
    <rect x="${padL}" y="${yOf(100).toFixed(1)}" width="${plotW}" height="${(yOf(75) - yOf(100)).toFixed(1)}" fill="rgba(5,150,105,0.07)" />

    ${[25, 50, 75]
      .map(
        (lv) => `<line x1="${padL}" y1="${yOf(lv).toFixed(1)}" x2="${w - padR}" y2="${yOf(lv).toFixed(1)}" stroke="var(--border-strong)" stroke-dasharray="4 4" />
        <text x="${padL - 6}" y="${(yOf(lv) + 3.5).toFixed(1)}" font-size="10" fill="var(--text-muted)" text-anchor="end">${lv}</text>`
      )
      .join('')}

    <polygon points="${area}" fill="${stroke}" opacity="0.14" />
    <polyline points="${pts.join(' ')}" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" />
    <circle cx="${xOf(history.length - 1).toFixed(1)}" cy="${yOf(last.score).toFixed(1)}" r="4.5" fill="${stroke}" stroke="var(--surface)" stroke-width="2" />

    <text x="${padL}" y="${h - 6}" font-size="10.5" fill="var(--text-muted)">${firstDate}</text>
    <text x="${padL + plotW / 2}" y="${h - 6}" font-size="10.5" fill="var(--text-muted)" text-anchor="middle">${midDate}</text>
    <text x="${w - padR}" y="${h - 6}" font-size="10.5" fill="var(--text-muted)" text-anchor="end">${lastDate}</text>
  </svg>`;
}

export function heatColor(val, mode = 'change1d') {
  const v = Number(val) || 0;
  if (mode === 'drawdown52w') {
    if (v <= -35) return '#7f1d1d';
    if (v <= -25) return '#991b1b';
    if (v <= -15) return '#dc2626';
    if (v <= -8) return '#ea580c';
    if (v <= -3) return '#475569';
    return '#047857';
  }
  if (v >= 3) return '#065f46';
  if (v >= 1.5) return '#059669';
  if (v > 0.2) return '#10b981';
  if (v >= -0.2) return '#475569';
  if (v > -1.5) return '#ef4444';
  if (v > -3) return '#dc2626';
  return '#991b1b';
}

// 经典 Squarified Treemap 算法：按市值/权重比例自动切分矩形，还原 Finviz 热力图质感
function squarifyLayout(items, x, y, w, h) {
  const valid = items.filter((d) => d._weight > 0).sort((a, b) => b._weight - a._weight);
  const total = valid.reduce((s, d) => s + d._weight, 0);
  if (!valid.length || total <= 0 || w <= 0 || h <= 0) return [];

  const area = w * h;
  const scaled = valid.map((d) => ({ ...d, _area: (d._weight / total) * area }));
  const rects = [];

  function worstRatio(row, side) {
    if (!row.length || side <= 0) return Infinity;
    const sum = row.reduce((s, d) => s + d._area, 0);
    let maxA = 0;
    let minA = Infinity;
    for (const d of row) {
      if (d._area > maxA) maxA = d._area;
      if (d._area < minA) minA = d._area;
    }
    const s2 = side * side;
    return Math.max((s2 * maxA) / (sum * sum), (sum * sum) / (s2 * minA));
  }

  function layoutRow(row, rx, ry, rw, rh) {
    const sum = row.reduce((s, d) => s + d._area, 0);
    if (rw >= rh) {
      const colW = sum / rh;
      let cy = ry;
      for (const d of row) {
        const ch = d._area / colW;
        rects.push({ item: d, x: rx, y: cy, w: colW, h: ch });
        cy += ch;
      }
      return { x: rx + colW, y: ry, w: rw - colW, h: rh };
    } else {
      const rowH = sum / rw;
      let cx = rx;
      for (const d of row) {
        const cw = d._area / rowH;
        rects.push({ item: d, x: cx, y: ry, w: cw, h: rowH });
        cx += cw;
      }
      return { x: rx, y: ry + rowH, w: rw, h: rh - rowH };
    }
  }

  let cx = x, cy = y, cw = w, ch = h;
  let row = [];
  for (const d of scaled) {
    const side = Math.min(cw, ch);
    if (!row.length || worstRatio([...row, d], side) <= worstRatio(row, side)) {
      row.push(d);
    } else {
      const next = layoutRow(row, cx, cy, cw, ch);
      cx = next.x; cy = next.y; cw = next.w; ch = next.h;
      row = [d];
    }
  }
  if (row.length) layoutRow(row, cx, cy, cw, ch);
  return rects;
}

export function renderTreemapHTML(items = [], mode = 'change1d', groupKey = 'sector') {
  const valid = items.filter((s) => s.ok);
  if (!valid.length) return '<div class="muted" style="padding:24px;text-align:center;">暂无热力图数据</div>';

  const groupMap = new Map();
  for (const s of valid) {
    const g = s[groupKey] || '其他';
    if (!groupMap.has(g)) groupMap.set(g, []);
    groupMap.get(g).push({ ...s, _weight: Math.max(8, s.capTier || s.weight || 10) });
  }

  const groups = [...groupMap.entries()].map(([name, list]) => ({
    name,
    list,
    _weight: list.reduce((sum, x) => sum + x._weight, 0)
  }));

  const W = 1200;
  const H = valid.length > 80 ? 740 : 520;
  const groupRects = squarifyLayout(groups, 0, 0, W, H);

  return `<div class="finviz-map" style="position:relative;width:100%;aspect-ratio:${W}/${H};min-height:460px;background:var(--border);border-radius:12px;overflow:hidden;border:1px solid var(--border-strong);">
    ${groupRects
      .map(({ item: grp, x, y, w, h }) => {
        const headerH = h > 56 ? 20 : 0;
        const innerRects = squarifyLayout(grp.list, 0, headerH, w, Math.max(1, h - headerH));
        const leftPct = (x / W) * 100;
        const topPct = (y / H) * 100;
        const widthPct = (w / W) * 100;
        const heightPct = (h / H) * 100;

        return `<div class="fv-group" style="position:absolute;left:${leftPct.toFixed(3)}%;top:${topPct.toFixed(3)}%;width:${widthPct.toFixed(3)}%;height:${heightPct.toFixed(3)}%;border:1.5px solid var(--bg);box-sizing:border-box;overflow:hidden;">
          ${headerH ? `<div class="fv-group-title">${grp.name}</div>` : ''}
          ${innerRects
            .map(({ item: s, x: ix, y: iy, w: iw, h: ih }) => {
              const bg = heatColor(s[mode], mode);
              const l = (ix / w) * 100;
              const t = (iy / h) * 100;
              const wi = (iw / w) * 100;
              const hi = (ih / h) * 100;
              const showFull = iw > 78 && ih > 52;
              const showMid = iw > 42 && ih > 28;
              const symSize = iw > 110 && ih > 72 ? 15 : iw > 62 ? 12 : 9.5;
              return `<div class="fv-cell" data-open-stock="${s.symbol}" style="position:absolute;left:${l.toFixed(2)}%;top:${t.toFixed(2)}%;width:${wi.toFixed(2)}%;height:${hi.toFixed(2)}%;background:${bg};" title="${s.symbol} ${s.name} · $${s.price} · 今日 ${fmtPct(s.change1d)} · 回撤 ${fmtPct(s.drawdown52w)}">
                <span class="fv-sym" style="font-size:${symSize}px;">${s.symbol}</span>
                ${showMid ? `<span class="fv-val">${fmtPct(s[mode])}</span>` : ''}
                ${showFull ? `<span class="fv-sub">${s.name} · $${s.price}</span>` : ''}
              </div>`;
            })
            .join('')}
        </div>`;
      })
      .join('')}
  </div>`;
}
