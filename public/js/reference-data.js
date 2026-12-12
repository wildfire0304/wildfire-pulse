// 大白话美股术语词典 + 5 层 AI/算力/航天产业链全景图谱

export const GLOSSARY_TERMS = [
  { term: 'VIX 恐慌指数', en: 'CBOE Volatility Index', cat: '情绪与恐慌', plain: '衡量标普 500 未来 30 天期权隐含波动率的指标。数字越高，说明华尔街愿意花越贵的保费买“暴跌保险”。', example: '风平浪静通常在 12~18 之间；超过 20 市场开始紧张；飙到 30 以上往往对应恐慌抛售与极端情绪宣泄。' },
  { term: '恐慌贪婪指数', en: 'Fear & Greed Index', cat: '情绪与恐慌', plain: 'CNN 把动量、涨跌宽度、新高新低、期权看跌比、VIX、垃圾债利差、股债避险 7 个指标合成的 0~100 温度计。', example: '低于 25 是“极度恐慌”（别人害怕的区间），高于 75 是“极度贪婪”（追高性价比下降的区间）。' },
  { term: '52 周回撤', en: 'Drawdown from 52W High', cat: '行情与技术', plain: '现价距离过去一年（或次新股上市以来）最高点已经跌去了多少百分比，用来直观衡量标的“打了几折”。', example: '某只前沿科技股最高 $225，现在 $139，回撤就是 -38%。通常 -10% 叫回调，-20% 叫进入技术熊市。' },
  { term: 'RSI 相对强弱指标', en: 'RSI (14)', cat: '行情与技术', plain: '统计过去 14 个交易日里“涨的力气”和“跌的力气”的比值，范围 0~100。', example: '跌破 30~35 常见于短期超卖（杀跌过猛容易有反抽），高于 70 说明短期涨得太急、情绪偏热。' },
  { term: 'MA50 / MA200 均线', en: 'Moving Averages', cat: '行情与技术', plain: '过去 50 个交易日（约 2.5 个月）和 200 个交易日（约 1 年）的平均收盘价，华尔街机构最常盯的牛熊分界线。', example: 'MA200 被称为“年线/牛熊线”。好公司回踩 MA200 往往吸引长线买盘，而跌破且反抽不过则说明趋势走弱。' },
  { term: '市场宽度', en: 'Market Breadth', cat: '情绪与恐慌', plain: '看指数上涨到底是“百花齐放”，还是只靠 3~5 只权重科技股硬撑。常用“站上 MA50 的股票占比”衡量。', example: '就像一个班平均分 90 分，如果全班都考 88~92 是宽度好；如果只有 2 个学霸考 100、其他人全不及格，就是宽度恶化。' },
  { term: 'Put / Call 比率', en: 'Put/Call Ratio', cat: '情绪与恐慌', plain: '看跌期权（Put）成交量除以看涨期权（Call）成交量。', example: '就像台风天前大家抢购雨伞和保险：Put/Call 飙高说明避险情绪浓，但极端高位有时反而是短期见底信号。' },
  { term: '垃圾债利差', en: 'High Yield Spread', cat: '宏观与债市', plain: '信用评级较低企业发债利率减去无风险美债利率的差值，是华尔街最灵敏的经济衰退警报器之一。', example: '经济好时大家敢借钱给小店，利差很窄；一旦担心经济出问题，债主会要求超高利息，利差瞬间走阔。' },
  { term: '10 年期美债收益率', en: 'US 10Y Treasury Yield', cat: '宏观与债市', plain: '全球资产定价的“无风险利率之锚”，直接决定科技股未来现金流折现到今天的估值高低。', example: '如果你存银行无风险都能拿 5% 利息，你对高估值科技股就会变得更挑剔；10Y 美债急涨往往压制纳指。' },
  { term: 'EPS 每股收益', en: 'Earnings Per Share', cat: '财报与基本面', plain: '公司这一季度赚的净利润，平均分摊到每一股股票头上是多少钱。', example: '一家面馆本季度净赚 100 万、总共 100 万股，EPS 就是 $1.00。华尔街最看重实际 EPS 比一致预期高多少。' },
  { term: '财报双 Beat', en: 'Double Beat', cat: '财报与基本面', plain: '一家公司当季的营收（Revenue）和每股收益（EPS）同时超过华尔街分析师的平均预期。', example: '好比期末考语文数学双双超目标分。但注意：如果双 Beat 后股价大跌，通常是因为“下季度指引不够猛”。' },
  { term: '业绩指引', en: 'Guidance', cat: '财报与基本面', plain: '公司管理层在发完财报后，对下一个季度或全年营收、毛利率给出的官方预测区间。', example: '股市永远炒未来：过去一季度考 95 分已经写在股价里了，如果老板说下季度可能只考 85 分，股价照样跌。' },
  { term: '财报背离', en: 'Earnings Divergence', cat: '财报与基本面', plain: '实际 EPS 超预期但次日股价大跌，或业绩不及预期但股价反涨的现象。', example: '通常发生在财报前股价已经提前暴涨（预期打满，利好出尽）或提前暴跌（利空出尽）。' },
  { term: 'CapEx 资本开支', en: 'Capital Expenditure', cat: 'AI与科技指标', plain: '公司花在买服务器、建数据中心、买 GPU 和盖厂房上的长期硬投入。', example: '微软/谷歌/Meta/亚马逊四巨头及 Anthropic 的算力开支，就是英伟达、博通、台积电和光模块公司的直接订单来源。' },
  { term: 'RPO 剩余履约义务', en: 'Remaining Performance Obligations', cat: 'AI与科技指标', plain: '云厂商和软件公司已经签了合同、但还没确认进账的“在手未来收入”。', example: '就像企业签了 3 年大单、钱分期确认。看甲骨文、微软、赛富时，RPO 增速比当季营收更能预告未来。' },
  { term: 'ARR 年度经常性收入', en: 'Annual Recurring Revenue', cat: 'AI与科技指标', plain: '订阅制 SaaS、大模型 API 与星链这类按月续费业务的“年化包月收入”。', example: '就像小区物业费，只要客户不退租每年稳收。ARR 增速和留存率决定了 Anthropic、Palantir 等软件股的估值天花板。' },
  { term: 'CoWoS 先进封装', en: 'Chip on Wafer on Substrate', cat: 'AI与科技指标', plain: '台积电把 AI GPU 芯片和 HBM 高带宽内存紧密拼在一起的核心封装工艺。', example: '就算芯片设计好了，CoWoS 产能排不上队也出不了货，它是全球 AI 算力供给的核心卡脖子环节之一。' },
  { term: 'HBM 高带宽内存', en: 'High Bandwidth Memory', cat: 'AI与科技指标', plain: '堆叠在 GPU 旁边、专门用来给大模型高速喂数据的特种存储芯片，主要玩家是 SK 海力士、美光、三星。', example: 'GPU 是厨师，HBM 是切好配齐的备菜台，备菜台太窄厨师再快也只能干等。' },
  { term: 'CPI / 核心 CPI', en: 'Consumer Price Index', cat: '宏观与债市', plain: '衡量美国普通家庭买菜、房租、看病、汽油等一揽子消费物价涨了多少；“核心 CPI”剔除了波动大的食品和能源。', example: '美联储最怕核心 CPI 顽固反弹，因为这会堵死降息空间，进而冲击成长股。' },
  { term: 'FOMC 议息会议', en: 'Federal Open Market Committee', cat: '宏观与债市', plain: '美联储每年开 8 次的最高利率决策会，决定加息、降息还是按兵不动，并发布点阵图（Dot Plot）。', example: '会议当天美东下午 2:00 发决议，2:30 主席发布会，美股经常在半小时内上下剧烈扫盘。' },
  { term: 'IPO 禁售期解禁', en: 'IPO Lock-up Expiration', cat: '筹码与监管', plain: '新股上市（如 2026 年上市的 SPCX / ANT）后，通常 180 天内早期投资人和员工不能卖股票；到期解禁可能带来筹码供给冲击。', example: '次新股基本面没变但临近解禁前后大跌，很多时候是市场提前消化老股东套现压力。' },
  { term: 'Form 4 内部人交易', en: 'SEC Form 4', cat: '筹码与监管', plain: '上市公司 CEO、CFO、董事等高管买卖自家股票后，必须在 2 个工作日内向美国证监会 SEC 提交的披露表。', example: '高管卖股（代码 S）原因很多（交税、买房），但掏真金白银在二级市场买股（代码 P）往往只有一条理由：觉得便宜了。' },
  { term: '13F 机构持仓报告', en: 'SEC Form 13F', cat: '筹码与监管', plain: '管理美股资产超过 1 亿美元的对冲基金和机构，每季度结束后 45 天内必须公开的多头持仓清单。', example: '巴菲特、段永平等大佬季度买了什么卖了什么，全来自 13F，但注意数据有最多 45 天滞后。' },
  { term: 'Short Interest 做空比例', en: 'Short % of Float', cat: '筹码与监管', plain: '被空头借来卖空的股票数量占总流通股的比例。FINRA 每半个月公开披露一次。', example: '通常 2%~4% 很正常；超过 15%~20% 说明空头押注极度拥挤，一旦出利好容易触发“逼空（Short Squeeze）”暴涨。' }
];

export const SUPPLY_CHAINS = [
  {
    layer: '01 · 算力芯片与定制 ASIC',
    desc: 'AI 数据中心的大脑与制程竞争，决定训练与推理效率的最高壁垒环节',
    tickers: ['NVDA', 'AVGO', 'AMD', 'MRVL', 'ARM', 'INTC']
  },
  {
    layer: '02 · 晶圆代工、光刻设备与存储',
    desc: '把设计图纸变成实体芯片的卖水人，设备垄断与高带宽存储（HBM）供需紧张',
    tickers: ['TSM', 'ASML', 'MU']
  },
  {
    layer: '03 · 算力服务器、高速网络与电力基建',
    desc: '机柜散热、数据中心互连与“AI 的尽头是电力”核心配套基建',
    tickers: ['SMCI', 'CSCO', 'GEV']
  },
  {
    layer: '04 · 超大规模云厂商与前沿大模型底座',
    desc: '投入千亿美元 CapEx 的算力金主与头部大模型核心标的（含 Anthropic）',
    tickers: ['ANT', 'MSFT', 'GOOGL', 'AMZN', 'META', 'ORCL', 'AAPL']
  },
  {
    layer: '05 · 商业航天、具身智能与企业级软件应用',
    desc: '前沿硬科技与高粘性订阅变现下游（含 SpaceX、特斯拉、Palantir 与网安龙头）',
    tickers: ['SPCX', 'TSLA', 'PLTR', 'NOW', 'CRM', 'CRWD', 'PANW']
  }
];
