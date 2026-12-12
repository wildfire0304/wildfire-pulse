import fs from 'node:fs/promises';
import path from 'node:path';
import https from 'node:https';
import { fileURLToPath } from 'node:url';
import { INDICES, SECTORS, STOCKS, ALL_SYMBOLS_MAP } from './symbols.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'public', 'data', 'market-snapshot.json');

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function httpsGetOnce(urlStr, headers = {}, agent = undefined, timeoutMs = 10000, redirectsLeft = 3) {
  return new Promise((resolve) => {
    let parsed;
    try {
      parsed = new URL(urlStr);
    } catch {
      return resolve({ ok: false, status: 0, text: '' });
    }
    const req = https.get(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        agent,
        headers: {
          'User-Agent': UA,
          Connection: 'keep-alive',
          ...headers
        },
        timeout: timeoutMs
      },
      (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const nextUrl = new URL(res.headers.location, urlStr).toString();
          return resolve(httpsGetOnce(nextUrl, headers, undefined, timeoutMs, redirectsLeft - 1));
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode || 0, text });
        });
      }
    );
    req.on('error', (err) => resolve({ ok: false, status: 0, text: '', err: err.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, status: 0, text: '', err: 'timeout' });
    });
  });
}

async function httpGetText(urlStr, headers = {}, retries = 3, agent = undefined) {
  let lastRes = { ok: false, status: 0, text: '' };
  for (let i = 0; i <= retries; i++) {
    lastRes = await httpsGetOnce(urlStr, headers, agent, 10000);
    if (lastRes.ok && lastRes.text) return lastRes;
    if (i < retries) await sleep(250 + i * 300);
  }
  return lastRes;
}

function round(n, digits = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return null;
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function avg(arr) {
  if (!arr.length) return null;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function computeRSI(closes, period = 14) {
  if (!closes || closes.length < period + 1) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return round(100 - 100 / (1 + rs), 1);
}

function classifyDrawdown(dd) {
  if (dd === null) return { level: 'unknown', label: '暂无', tone: 'neutral' };
  if (dd <= -25) return { level: 'extreme', label: '深跌恐慌区', tone: 'danger' };
  if (dd <= -20) return { level: 'bear', label: '技术熊市区', tone: 'danger' };
  if (dd <= -10) return { level: 'correction', label: '明显回调区', tone: 'warning' };
  if (dd <= -5) return { level: 'pullback', label: '温和回撤', tone: 'info' };
  return { level: 'near-high', label: '高位强势区', tone: 'success' };
}

function parseYahooPayload(metaInfo, payload) {

  const meta = payload.meta || {};
  const quote = payload.indicators?.quote?.[0] || {};
  const timestamps = payload.timestamp || [];
  const rawCloses = quote.close || [];
  const rawHighs = quote.high || [];
  const rawLows = quote.low || [];
  const rawVolumes = quote.volume || [];

  const bars = [];
  for (let i = 0; i < rawCloses.length; i++) {
    const c = rawCloses[i];
    if (typeof c === 'number' && !Number.isNaN(c)) {
      bars.push({
        t: timestamps[i],
        close: c,
        high: typeof rawHighs[i] === 'number' ? rawHighs[i] : c,
        low: typeof rawLows[i] === 'number' ? rawLows[i] : c,
        volume: typeof rawVolumes[i] === 'number' ? rawVolumes[i] : 0
      });
    }
  }

  if (!bars.length) {
    return { ...metaInfo, ok: false, error: 'empty_bars' };
  }

  const closes = bars.map((b) => b.close);
  const price = typeof meta.regularMarketPrice === 'number' ? meta.regularMarketPrice : closes[closes.length - 1];
  const prevClose =
    closes.length >= 2
      ? closes[closes.length - 2]
      : typeof meta.chartPreviousClose === 'number'
      ? meta.chartPreviousClose
      : price;

  const close5d = closes.length >= 6 ? closes[closes.length - 6] : closes[0];
  const close20d = closes.length >= 21 ? closes[closes.length - 21] : closes[0];

  const high52w = Math.max(...bars.map((b) => b.high), meta.fiftyTwoWeekHigh || 0);
  const low52w = Math.min(...bars.map((b) => b.low), meta.fiftyTwoWeekLow || Infinity);

  const change1d =
    typeof meta.regularMarketChangePercent === 'number'
      ? meta.regularMarketChangePercent
      : prevClose
      ? ((price - prevClose) / prevClose) * 100
      : 0;
  const change5d = close5d ? ((price - close5d) / close5d) * 100 : 0;
  const change20d = close20d ? ((price - close20d) / close20d) * 100 : 0;
  const drawdown52w = high52w ? ((price - high52w) / high52w) * 100 : 0;

  // 次新股（如 SPCX / ANT）交易日不足 50/200 天时安全留空，不造假
  const ma20 = closes.length >= 20 ? avg(closes.slice(-20)) : closes.length >= 5 ? avg(closes) : null;
  const ma50 = closes.length >= 50 ? avg(closes.slice(-50)) : null;
  const ma125 = closes.length >= 125 ? avg(closes.slice(-125)) : null;
  const ma200 = closes.length >= 200 ? avg(closes.slice(-200)) : null;
  const rsi14 = computeRSI(closes, 14);

  const rangePos52w = high52w > low52w ? ((price - low52w) / (high52w - low52w)) * 100 : 50;
  const lastVol = bars[bars.length - 1]?.volume || 0;
  const avgVol20 = avg(bars.slice(-20).map((b) => b.volume)) || 0;

  return {
    ...metaInfo,
    ok: true,
    tradingDaysCount: bars.length,
    currency: meta.currency || 'USD',
    exchange: meta.exchangeName || '',
    marketTime: meta.regularMarketTime ? new Date(meta.regularMarketTime * 1000).toISOString() : null,
    price: round(price, 2),
    prevClose: round(prevClose, 2),
    change1d: round(change1d, 2),
    change5d: round(change5d, 2),
    change20d: round(change20d, 2),
    high52w: round(high52w, 2),
    low52w: round(low52w, 2),
    drawdown52w: round(drawdown52w, 2),
    rangePos52w: round(rangePos52w, 1),
    ma20: round(ma20, 2),
    ma50: round(ma50, 2),
    ma125: round(ma125, 2),
    ma200: round(ma200, 2),
    distMa20: ma20 ? round(((price - ma20) / ma20) * 100, 2) : null,
    distMa50: ma50 ? round(((price - ma50) / ma50) * 100, 2) : null,
    distMa125: ma125 ? round(((price - ma125) / ma125) * 100, 2) : null,
    distMa200: ma200 ? round(((price - ma200) / ma200) * 100, 2) : null,
    rsi14,
    volume: lastVol,
    volRatio20: avgVol20 ? round(lastVol / avgVol20, 2) : null,
    panicMeta: classifyDrawdown(drawdown52w),
    sparkline: closes.slice(-30).map((v) => round(v, 2))
  };
}

async function runPool(items, worker, concurrency = 6) {
  const results = new Array(items.length);
  let idx = 0;
  async function next() {
    while (idx < items.length) {
      const cur = idx++;
      results[cur] = await worker(items[cur], cur);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, next));
  return results;
}

const CNN_RATING_ZH = {
  'extreme fear': '极度恐慌',
  fear: '恐慌',
  neutral: '中性',
  greed: '贪婪',
  'extreme greed': '极度贪婪'
};

async function fetchCnnFearGreed() {
  try {
    const res = await httpGetText(
      'https://production.dataviz.cnn.io/index/fearandgreed/graphdata',
      {
        Accept: 'application/json',
        Referer: 'https://edition.cnn.com/',
        Origin: 'https://edition.cnn.com'
      },
      2
    );
    if (!res.ok || !res.text) return { ok: false, error: `HTTP ${res.status}` };
    const data = JSON.parse(res.text);
    const fg = data.fear_and_greed || {};
    const hist = (data.fear_and_greed_historical?.data || []).slice(-90).map((pt) => ({
      date: new Date(pt.x).toISOString().slice(0, 10),
      score: round(pt.y, 1),
      rating: pt.rating
    }));

    const subKeys = [
      { key: 'market_momentum_sp500', name: '标普 500 动量', plain: '标普 500 相对 125 日均线的偏离，看大盘趋势是冲高还是破位' },
      { key: 'stock_price_strength', name: '52周新高/新低比', plain: '纽交所创 52 周新高的股票 vs 创新低的股票，反映赚钱效应' },
      { key: 'stock_price_breadth', name: '涨跌成交量宽度', plain: '上涨股票成交量 vs 下跌股票成交量（McClellan 宽度）' },
      { key: 'put_call_options', name: '期权看跌/看涨比', plain: '看跌期权买盘越拥挤，说明华尔街花钱买保险防崩盘的情绪越重' },
      { key: 'market_volatility_vix', name: 'VIX 波动率水位', plain: 'VIX 相对自身 50 日均线的位置，急飙往往对应恐慌宣泄' },
      { key: 'junk_bond_demand', name: '垃圾债利差需求', plain: '高收益垃圾债与投资级债的利差，利差走阔代表资金不敢借钱给弱企业' },
      { key: 'safe_haven_demand', name: '股债避险轮动', plain: '近 20 日美股回报 vs 美债回报，资金躲进美债说明避险情绪浓' }
    ];

    const indicators = subKeys.map((item) => {
      const raw = data[item.key] || {};
      const lastPt = raw.data?.[raw.data.length - 1];
      return {
        key: item.key,
        name: item.name,
        plain: item.plain,
        score: round(raw.score, 1),
        rating: raw.rating || 'neutral',
        ratingZh: CNN_RATING_ZH[raw.rating] || raw.rating || '中性',
        latestValue: lastPt ? round(lastPt.y, 2) : null
      };
    });

    return {
      ok: true,
      source: 'CNN Fear & Greed Index',
      score: round(fg.score, 1),
      rating: fg.rating || 'neutral',
      ratingZh: CNN_RATING_ZH[fg.rating] || fg.rating || '中性',
      timestamp: fg.timestamp || null,
      previousClose: round(fg.previous_close, 1),
      previous1Week: round(fg.previous_1_week, 1),
      previous1Month: round(fg.previous_1_month, 1),
      previous1Year: round(fg.previous_1_year, 1),
      history90d: hist,
      indicators
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function parseMarketCap(str) {
  if (!str || typeof str !== 'string') return 0;
  const n = Number(str.replace(/[$,\s]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatCapZh(num) {
  if (!num || num <= 0) return '—';
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}万亿`;
  if (num >= 1e8) return `$${(num / 1e8).toFixed(1)}亿`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(0)}百万`;
  return `$${num}`;
}

function formatDateYMD(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getBusinessDates(baseDate, pastDays = 4, futureDays = 9) {
  const past = [];
  const future = [];
  let cursor = new Date(baseDate);
  while (past.length < pastDays) {
    cursor = new Date(cursor.getTime() - 86400000);
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) past.push(formatDateYMD(cursor));
  }
  cursor = new Date(baseDate);
  for (let i = 0; future.length < futureDays; i++) {
    const d = new Date(cursor.getTime() + i * 86400000);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) future.push(formatDateYMD(d));
  }
  return { past, future };
}

function computeAttentionScore(row, capNum, inWatchlist) {
  let score = 0;
  if (capNum >= 500e9) score += 55;
  else if (capNum >= 100e9) score += 45;
  else if (capNum >= 30e9) score += 34;
  else if (capNum >= 10e9) score += 24;
  else if (capNum >= 2e9) score += 14;
  else score += 6;

  const ests = Number(row.noOfEsts) || 0;
  score += Math.min(25, Math.round(ests * 1.8));
  if (inWatchlist) score += 20;
  return Math.min(99, score);
}

const TIME_ZH = {
  'time-pre-market': '盘前',
  'time-after-hours': '盘后',
  'time-not-supplied': '待定'
};

async function fetchNasdaqEarnings() {
  const now = new Date();
  const { past, future } = getBusinessDates(now, 4, 9);
  const allDates = [...past.map((d) => ({ date: d, bucket: 'past' })), ...future.map((d) => ({ date: d, bucket: 'future' }))];

  const fetched = await runPool(
    allDates,
    async ({ date, bucket }) => {
      const res = await httpGetText(`https://api.nasdaq.com/api/calendar/earnings?date=${date}`, { Accept: 'application/json' }, 1);
      if (!res.ok || !res.text) return { date, bucket, rows: [] };
      try {
        const json = JSON.parse(res.text);
        return { date, bucket, rows: json?.data?.rows || [] };
      } catch {
        return { date, bucket, rows: [] };
      }
    },
    4
  );

  const upcoming = [];
  const recentResults = [];

  for (const item of fetched) {
    for (const r of item.rows) {
      const sym = (r.symbol || '').trim().toUpperCase();
      if (!sym) continue;
      const capNum = parseMarketCap(r.marketCap);
      const watchItem = ALL_SYMBOLS_MAP.get(sym);
      const inWatchlist = Boolean(watchItem);
      const ests = Number(r.noOfEsts) || 0;

      if (!inWatchlist && capNum < 2e9 && ests < 4) continue;

      const base = {
        date: item.date,
        symbol: sym,
        name: watchItem ? `${watchItem.name} (${r.name})` : r.name,
        cnName: watchItem?.name || null,
        inWatchlist,
        marketCapNum: capNum,
        marketCapStr: formatCapZh(capNum),
        time: TIME_ZH[r.time] || '待定',
        fiscalQuarter: r.fiscalQuarterEnding || '—',
        epsForecast: r.epsForecast || '—',
        noOfEsts: ests,
        attentionScore: computeAttentionScore(r, capNum, inWatchlist),
        focus3: watchItem?.focus3 || [
          '营收与 EPS 是否同时跑赢华尔街一致预期（双 Beat）',
          '管理层对下季度营收与毛利率的指引（Guidance）是上修还是保守',
          '电话会中对需求周期、关税/利率及 AI 投入回报的表态'
        ]
      };

      if (item.bucket === 'future') {
        upcoming.push(base);
      } else if (r.eps && r.eps !== 'N/A') {
        const surpriseNum = Number(r.surprise);
        const verdict = Number.isFinite(surpriseNum)
          ? surpriseNum > 1
            ? '超预期'
            : surpriseNum < -1
            ? '不及预期'
            : '符合预期'
          : '已披露';
        recentResults.push({
          ...base,
          epsActual: r.eps,
          surprisePct: Number.isFinite(surpriseNum) ? round(surpriseNum, 2) : null,
          verdict
        });
      }
    }
  }

  upcoming.sort((a, b) => a.date.localeCompare(b.date) || b.attentionScore - a.attentionScore);
  recentResults.sort((a, b) => b.date.localeCompare(a.date) || b.marketCapNum - a.marketCapNum);

  return {
    ok: upcoming.length > 0 || recentResults.length > 0,
    source: 'Nasdaq Public Earnings Calendar',
    upcoming: upcoming.slice(0, 60),
    hotUpcoming: [...upcoming].sort((a, b) => b.attentionScore - a.attentionScore).slice(0, 10),
    recentResults: recentResults.slice(0, 30)
  };
}

function decodeXml(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml, sourceLabel) {
  const items = [];
  const regex = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = regex.exec(xml)) !== null) {
    const block = m[1];
    const getTag = (tag) => {
      const r = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i').exec(block);
      return r ? decodeXml(r[1]) : '';
    };
    const title = getTag('title');
    const link = getTag('link');
    const description = getTag('description');
    const pubDateRaw = getTag('pubDate');
    const pubTime = pubDateRaw ? new Date(pubDateRaw) : null;
    const isoDate = pubTime && !Number.isNaN(pubTime.getTime()) ? pubTime.toISOString() : new Date().toISOString();
    if (title && link) {
      items.push({
        title,
        link,
        description: description.slice(0, 260),
        source: sourceLabel,
        publishedAt: isoDate,
        date: isoDate.slice(0, 10)
      });
    }
  }
  return items;
}

const TICKER_PATTERNS = [
  ...STOCKS.filter((s) => s.symbol.length >= 3).map((s) => ({ symbol: s.symbol, cn: s.name, regex: new RegExp(`\\b${s.symbol}\\b`) })),
  { symbol: 'NVDA', cn: '英伟达', regex: /\bNvidia\b/i },
  { symbol: 'AAPL', cn: '苹果', regex: /\bApple\b/i },
  { symbol: 'MSFT', cn: '微软', regex: /\bMicrosoft\b/i },
  { symbol: 'AMZN', cn: '亚马逊', regex: /\bAmazon\b/i },
  { symbol: 'GOOGL', cn: '谷歌', regex: /\b(Alphabet|Google)\b/i },
  { symbol: 'META', cn: 'Meta', regex: /\bMeta\b/i },
  { symbol: 'TSLA', cn: '特斯拉', regex: /\bTesla\b/i },
  { symbol: 'AVGO', cn: '博通', regex: /\bBroadcom\b/i },
  { symbol: 'SPCX', cn: 'SpaceX', regex: /\b(SpaceX|Starlink|Starship)\b/i },
  { symbol: 'ANT', cn: 'Anthropic', regex: /\b(Anthropic|Claude)\b/i },
  { symbol: 'ORCL', cn: '甲骨文', regex: /\bOracle\b/i },
  { symbol: 'TSM', cn: '台积电', regex: /\b(TSMC|Taiwan Semiconductor)\b/i },
  { symbol: 'AMD', cn: '超威半导体', regex: /\bAMD\b/ },
  { symbol: 'INTC', cn: '英特尔', regex: /\bIntel\b/i },
  { symbol: 'PLTR', cn: 'Palantir', regex: /\bPalantir\b/i },
  { symbol: 'JPM', cn: '摩根大通', regex: /\b(JPMorgan|JP Morgan)\b/i },
  { symbol: 'COST', cn: '好市多', regex: /\bCostco\b/i },
  { symbol: 'WMT', cn: '沃尔玛', regex: /\bWalmart\b/i },
  { symbol: 'NFLX', cn: '奈飞', regex: /\bNetflix\b/i },
  { symbol: 'LLY', cn: '礼来', regex: /\bEli Lilly\b/i },
  { symbol: 'MU', cn: '美光科技', regex: /\bMicron\b/i }
];

function classifyNews(item) {
  const text = `${item.title} ${item.description}`;
  const tickers = [];
  const seen = new Set();
  for (const p of TICKER_PATTERNS) {
    if (p.regex.test(text) && !seen.has(p.symbol)) {
      seen.add(p.symbol);
      tickers.push(p.symbol);
    }
  }

  let category = '市场综合';
  let plainCue = '只看公开事实本身，结合大盘恐慌水位判断市场是情绪宣泄还是逻辑反转。';

  if (/\b(Fed|Federal Reserve|Powell|CPI|PPI|inflation|rate cut|Treasury|yield|jobs|payroll|GDP|tariff|recession)\b/i.test(text)) {
    category = '宏观与美联储';
    plainCue = '涉及利率、通胀或关税预期，直接影响 10 年期美债收益率与成长股估值分母。';
  } else if (/\b(AI|Nvidia|Anthropic|Claude|OpenAI|chip|semiconductor|GPU|Broadcom|TSMC|AMD|Intel|data center|SpaceX|Starlink)\b/i.test(text)) {
    category = 'AI与前沿科技';
    plainCue = 'AI 算力、大模型或商业航天核心变量，重点看资本开支（CapEx）与商业化落地进度。';
  } else if (/\b(earnings|revenue|EPS|guidance|quarter|beat|miss|forecast)\b/i.test(text)) {
    category = '财报与个股';
    plainCue = '财报期价格波动放大，口诀：当季实际业绩代表过去，下季指引（Guidance）决定明天。';
  } else if (/\b(Apple|Microsoft|Google|Alphabet|Amazon|Meta|Tesla|Oracle|Netflix|software|cloud)\b/i.test(text)) {
    category = '科技巨头';
    plainCue = '权重科技股动向对纳指与标普 500 牵引力最大。';
  } else if (/\b(bank|JPMorgan|Goldman|bond|credit|crypto|Bitcoin|Coinbase|ETF|Wall Street)\b/i.test(text)) {
    category = '金融与债市';
    plainCue = '反映华尔街流动性、信用利差与机构风险偏好变化。';
  } else if (/\b(oil|energy|gold|war|Iran|China|retail|consumer|Walmart|Costco)\b/i.test(text)) {
    category = '消费与地缘';
    plainCue = '关联美国消费韧性、大宗商品价格或地缘供给冲击。';
  }

  return {
    ...item,
    category,
    tickers: tickers.slice(0, 4),
    plainCue
  };
}

async function fetchNewsFeeds() {
  const feeds = [
    { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114', source: 'CNBC 要闻' },
    { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664', source: 'CNBC 金融' },
    { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=19854910', source: 'CNBC 科技' },
    { url: 'https://news.google.com/rss/search?q=(S%26P+500+OR+Nasdaq+OR+Nvidia+OR+SpaceX+OR+Anthropic+OR+Federal+Reserve)+when:2d&hl=en-US&gl=US&ceid=US:en', source: 'Google News 美股' }
  ];

  const chunks = await runPool(
    feeds,
    async (f) => {
      const res = await httpGetText(f.url, {}, 1);
      if (!res.ok || !res.text) return [];
      return parseRssItems(res.text, f.source);
    },
    4
  );

  const seenTitles = new Set();
  const merged = [];
  for (const list of chunks) {
    for (const item of list) {
      const key = item.title.toLowerCase().slice(0, 64);
      if (seenTitles.has(key)) continue;
      seenTitles.add(key);
      merged.push(classifyNews(item));
    }
  }

  merged.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return {
    ok: merged.length > 0,
    sources: ['CNBC RSS', 'Google News US Markets RSS'],
    items: merged.slice(0, 45)
  };
}

function buildWildfireComposite(indices, sectors, stocks, cnn) {
  const spx = indices.find((x) => x.symbol === '^GSPC');
  const vix = indices.find((x) => x.symbol === '^VIX');
  const validSectors = sectors.filter((x) => x.ok);
  const validStocks = stocks.filter((x) => x.ok);

  const vixVal = vix?.price ?? 20;
  const vixScore = Math.max(5, Math.min(95, round(100 - (vixVal - 10) * 3.1, 1)));

  const allTracked = [...validSectors, ...validStocks];
  const withMa20 = allTracked.filter((x) => x.distMa20 !== null);
  const withMa50 = allTracked.filter((x) => x.distMa50 !== null);
  const withMa200 = allTracked.filter((x) => x.distMa200 !== null);

  const aboveMa20 = withMa20.filter((x) => x.distMa20 >= 0).length;
  const aboveMa50 = withMa50.filter((x) => x.distMa50 >= 0).length;
  const aboveMa200 = withMa200.filter((x) => x.distMa200 >= 0).length;

  const breadth20Pct = withMa20.length ? round((aboveMa20 / withMa20.length) * 100, 1) : 50;
  const breadth50Pct = withMa50.length ? round((aboveMa50 / withMa50.length) * 100, 1) : 50;
  const breadth200Pct = withMa200.length ? round((aboveMa200 / withMa200.length) * 100, 1) : 50;

  const rsis = allTracked.map((x) => x.rsi14).filter((x) => typeof x === 'number').sort((a, b) => a - b);
  const medianRsi = rsis.length ? rsis[Math.floor(rsis.length / 2)] : 50;
  const oversoldCount = validStocks.filter((x) => x.rsi14 !== null && x.rsi14 < 35).length;
  const overboughtCount = validStocks.filter((x) => x.rsi14 !== null && x.rsi14 > 70).length;

  const spxDist125 = spx?.distMa125 ?? 0;
  const momentumScore = Math.max(5, Math.min(95, round(50 + spxDist125 * 4.5, 1)));

  const avgSectorDd = avg(validSectors.map((x) => x.drawdown52w)) ?? -5;
  const ddScore = Math.max(5, Math.min(95, round(100 + avgSectorDd * 4.2, 1)));

  const composite = round(vixScore * 0.28 + breadth50Pct * 0.24 + medianRsi * 0.18 + momentumScore * 0.15 + ddScore * 0.15, 1);
  const label =
    composite < 25
      ? '极度恐慌'
      : composite < 45
      ? '偏恐慌'
      : composite <= 55
      ? '中性观望'
      : composite <= 75
      ? '偏贪婪'
      : '极度贪婪';

  const deepCorrectionStocks = validStocks.filter((x) => x.drawdown52w <= -20).length;
  const pullbackStocks = validStocks.filter((x) => x.drawdown52w <= -10 && x.drawdown52w > -20).length;

  return {
    score: composite,
    label,
    formula: 'Wildfire 自检恐慌分 = VIX水位(28%) + 站上MA50宽度(24%) + 标的RSI中位数(18%) + 标普125日动量(15%) + 12板块回撤健康度(15%)',
    components: [
      { name: 'VIX 波动率分', score: vixScore, detail: `当前 VIX = ${vixVal}` },
      { name: 'MA50 市场宽度', score: breadth50Pct, detail: `${aboveMa50}/${withMa50.length} 只站上 50 日均线` },
      { name: 'RSI 情绪中位数', score: medianRsi, detail: `超卖(<35): ${oversoldCount} 只 · 超买(>70): ${overboughtCount} 只` },
      { name: '标普 125 日动量', score: momentumScore, detail: `标普距 MA125 偏离 ${spxDist125 >= 0 ? '+' : ''}${spxDist125}%` },
      { name: '12板块回撤健康度', score: ddScore, detail: `12大板块距52周高点均值 ${round(avgSectorDd, 2)}%` }
    ],
    breadth: {
      total20: withMa20.length,
      total50: withMa50.length,
      total200: withMa200.length,
      aboveMa20,
      aboveMa50,
      aboveMa200,
      pctMa20: breadth20Pct,
      pctMa50: breadth50Pct,
      pctMa200: breadth200Pct,
      medianRsi,
      oversoldCount,
      overboughtCount,
      deepCorrectionStocks,
      pullbackStocks
    },
    cnnDelta: cnn?.ok ? round(composite - cnn.score, 1) : null
  };
}

export async function fetchAllMarketData() {
  const startedAt = Date.now();
  console.log('[Wildfire Pulse] 开始抓取美股公开数据 (HTTP/1.1 Keep-Alive 分批复用)...');

  const allQuoteMeta = [
    ...INDICES.map((x) => ({ ...x, _group: 'index' })),
    ...SECTORS.map((x) => ({ ...x, _group: 'sector' })),
    ...STOCKS.map((x) => ({ ...x, _group: 'stock' }))
  ];

  async function fetchAllYahooQuotes() {
    const agent1 = new https.Agent({ keepAlive: true, maxSockets: 1 });
    const agent2 = new https.Agent({ keepAlive: true, maxSockets: 1 });
    try {
      const results = [];
      let failLogged = 0;
      for (const metaInfo of allQuoteMeta) {
        const encoded = encodeURIComponent(metaInfo.symbol);
        let res = await httpGetText(
          `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?range=1y&interval=1d`,
          { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          2,
          agent1
        );
        if (!res.ok) {
          res = await httpGetText(
            `https://query2.finance.yahoo.com/v8/finance/chart/${encoded}?range=1y&interval=1d`,
            { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
            1,
            agent2
          );
        }
        if (res.ok && res.text) {
          try {
            const json = JSON.parse(res.text);
            const payload = json?.chart?.result?.[0];
            if (payload) {
              results.push(parseYahooPayload(metaInfo, payload));
              continue;
            }
          } catch (e) {
            if (failLogged++ < 3) console.error('[Yahoo parse err]', metaInfo.symbol, e.message);
          }
        } else if (failLogged++ < 3) {
          console.error('[Yahoo http err]', metaInfo.symbol, res.status, res.err || res.text.slice(0, 80));
        }
        results.push({ ...metaInfo, ok: false, error: res.err || `HTTP_${res.status}` });
      }
      return results;
    } finally {
      agent1.destroy();
      agent2.destroy();
    }
  }

  const allQuotes = await fetchAllYahooQuotes();
  const [cnn, earnings, news] = await Promise.all([
    fetchCnnFearGreed(),
    fetchNasdaqEarnings(),
    fetchNewsFeeds()
  ]);

  const indices = allQuotes.filter((x) => x._group === 'index');
  const sectors = allQuotes.filter((x) => x._group === 'sector');
  const stocks = allQuotes.filter((x) => x._group === 'stock');

  const wildfireSentiment = buildWildfireComposite(indices, sectors, stocks, cnn);

  const snapshot = {
    brand: 'Wildfire Pulse',
    brandZh: '野火看盘',
    generatedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    sources: {
      quotes: {
        ok: indices.some((x) => x.ok) && stocks.some((x) => x.ok),
        provider: 'Yahoo Finance Public Chart API',
        count: allQuotes.filter((x) => x.ok).length,
        total: allQuotes.length
      },
      fearGreed: { ok: cnn.ok, provider: 'CNN Fear & Greed Index' },
      earnings: {
        ok: earnings.ok,
        provider: 'Nasdaq Public Earnings Calendar',
        upcomingCount: earnings.upcoming.length,
        resultsCount: earnings.recentResults.length
      },
      news: { ok: news.ok, provider: 'CNBC RSS + Google News US RSS', count: news.items.length }
    },
    indices,
    sectors,
    stocks,
    cnnFearGreed: cnn,
    wildfireSentiment,
    earnings,
    news
  };

  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(snapshot, null, 2), 'utf8');
  console.log(
    `[Wildfire Pulse] 抓取完成 (${snapshot.durationMs}ms): 行情 ${snapshot.sources.quotes.count}/${snapshot.sources.quotes.total} 只, CNN=${cnn.ok ? cnn.score : 'N/A'}, 财报 ${earnings.upcoming.length}+${earnings.recentResults.length}, 快讯 ${news.items.length} 条`
  );
  return snapshot;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fetchAllMarketData().catch((err) => {
    console.error('[Wildfire Pulse] 抓取失败:', err);
    process.exit(1);
  });
}
