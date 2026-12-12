// Wildfire Pulse 核心美股观测池（8 指数/宏观 + 12 板块 ETF + 34 核心美股，含 SPCX / ANT / INTC）

export const INDICES = [
  { symbol: '^GSPC', code: 'SPX', name: '标普 500', enName: 'S&P 500', role: '美股大盘基准', unit: 'pts' },
  { symbol: '^IXIC', code: 'COMP', name: '纳斯达克综合', enName: 'Nasdaq Composite', role: '科技与成长风向标', unit: 'pts' },
  { symbol: '^DJI', code: 'DJI', name: '道琼斯工业', enName: 'Dow Jones', role: '传统蓝筹与价值股', unit: 'pts' },
  { symbol: '^RUT', code: 'RUT', name: '罗素 2000', enName: 'Russell 2000', role: '中小盘风险偏好与内需', unit: 'pts' },
  { symbol: '^VIX', code: 'VIX', name: 'VIX 恐慌指数', enName: 'CBOE Volatility Index', role: '标普未来30天期权隐含波动率', unit: 'vix' },
  { symbol: '^TNX', code: 'US10Y', name: '10年期美债收益率', enName: 'US 10Y Treasury Yield', role: '全球资产定价之锚', unit: 'pct' },
  { symbol: 'DX-Y.NYB', code: 'DXY', name: '美元指数', enName: 'US Dollar Index', role: '全球流动性与汇率压力表', unit: 'pts' },
  { symbol: 'GC=F', code: 'GOLD', name: 'COMEX 黄金', enName: 'Gold Futures', role: '避险情绪与降息交易参照', unit: 'usd' }
];

export const SECTORS = [
  { symbol: 'XLK', name: '科技软件硬件', enName: 'Technology', weight: 31, plainNote: '美股最大权重发动机，对利率与AI资本开支最敏感' },
  { symbol: 'SMH', name: '半导体与AI算力', enName: 'Semiconductors', weight: 14, plainNote: '算力铲子股集中营，弹性通常是大盘的 1.8~2.5 倍' },
  { symbol: 'XLF', name: '金融与银行', enName: 'Financials', weight: 13, plainNote: '看净息差、信贷违约率与并购投行周期' },
  { symbol: 'XLV', name: '医疗与减肥药', enName: 'Health Care', weight: 11, plainNote: '兼具刚需防守与创新药进攻属性，受医保政策影响大' },
  { symbol: 'XLY', name: '可选消费', enName: 'Consumer Discretionary', weight: 10, plainNote: '亚马逊与特斯拉占大头，直接反映美国居民钱包厚度' },
  { symbol: 'XLC', name: '通信与互联网', enName: 'Communication Services', weight: 9, plainNote: 'Meta 与谷歌主导，核心盯数字广告景气度与流媒体订阅' },
  { symbol: 'XLI', name: '工业与航天国防', enName: 'Industrials', weight: 8, plainNote: '商业航天、电网改造、制造业回流与军工订单晴雨表' },
  { symbol: 'XLP', name: '必选日常消费', enName: 'Consumer Staples', weight: 6, plainNote: '超市与日用品，大盘暴跌时的典型避风港' },
  { symbol: 'XLE', name: '传统油气能源', enName: 'Energy', weight: 4, plainNote: '跟随原油与中东地缘局势波动，常与科技股跷跷板' },
  { symbol: 'XLU', name: '公用事业与电力', enName: 'Utilities', weight: 3.5, plainNote: '过去是收息防守股，如今叠加了 AI 数据中心抢电逻辑' },
  { symbol: 'XLRE', name: '房地产 REITs', enName: 'Real Estate', weight: 2.5, plainNote: '对 10 年期美债利率极其敏感，降息周期弹性大' },
  { symbol: 'XLB', name: '基础材料化工', enName: 'Materials', weight: 2.2, plainNote: '铜铝金化工等上游原材料，反映全球制造业冷暖' }
];

export const STOCKS = [
  { symbol: 'NVDA', name: '英伟达', sector: '半导体与AI算力', capTier: 4100, chain: 'AI算力芯片', focus3: ['数据中心营收增速与新一代机柜出货节奏', '毛利率能否稳守 73%~75% 核心区间', '四大云厂商及大模型巨头下季度资本开支指引'] },
  { symbol: 'AAPL', name: '苹果', sector: '科技软件硬件', capTier: 3600, chain: '智能终端', focus3: ['iPhone 换机周期与大中华区销量表现', '服务业务（App Store/订阅）高毛利增速', '端侧 AI 落地进展与回购分红力度'] },
  { symbol: 'MSFT', name: '微软', sector: '科技软件硬件', capTier: 3300, chain: '云与大模型', focus3: ['Azure 云业务增速及 AI 贡献占比', '资本开支（CapEx）膨胀对自由现金流的影响', 'Copilot 企业端付费转化率与续费情况'] },
  { symbol: 'AMZN', name: '亚马逊', sector: '可选消费', capTier: 2300, chain: '云与电商', focus3: ['AWS 云增速与自研芯片 Trainium 部署进度', '北美零售营业利润率改善幅度', '高毛利广告业务增长斜率'] },
  { symbol: 'GOOGL', name: '谷歌', sector: '通信与互联网', capTier: 2250, chain: '云与大模型', focus3: ['AI 搜索对传统搜索广告点击与单价的影响', 'Google Cloud 利润率与 TPU 算力对外需求', '反垄断进展与全年资本开支指引'] },
  { symbol: 'META', name: 'Meta', sector: '通信与互联网', capTier: 1650, chain: 'AI应用与社交', focus3: ['广告展示量与平均单价（CPM）双升势头', '全年 AI 数据中心资本开支上限是否继续上调', 'Reels、WhatsApp 与开源模型商业化效率'] },
  { symbol: 'TSLA', name: '特斯拉', sector: '可选消费', capTier: 1200, chain: '智驾与机器人', focus3: ['剔除碳积分后的汽车主业毛利率底线', 'FSD 自动驾驶渗透率与 Robotaxi 落地进展', '储能业务（Megapack）装机增速与 Optimus 进展'] },
  { symbol: 'AVGO', name: '博通', sector: '半导体与AI算力', capTier: 1500, chain: '定制ASIC与网络', focus3: ['云巨头定制 AI ASIC（XPU）订单与新大客户拓展', '高速以太网交换芯片在 AI 集群中的渗透', 'VMware 软件订阅续费率与利润率'] },
  { symbol: 'SPCX', name: 'SpaceX', sector: '工业与航天国防', capTier: 1100, chain: '商业航天与星链', isRecentIpo: true, ipoNote: '2026年6月 Nasdaq 上市', focus3: ['Starlink 星链全球订阅用户数、ARPU 与自由现金流', 'Starship 星舰高频复用发射进度与单次发射成本下降', '政府国防合同、手机直连卫星（Direct to Cell）商业化节奏'] },
  { symbol: 'TSM', name: '台积电', sector: '半导体与AI算力', capTier: 1050, chain: '晶圆代工', focus3: ['先进制程（3nm/2nm）与 CoWoS 封装产能排期', '全年美元营收指引与资本开支区间', '海外晶圆厂良率爬坡对整体毛利率的影响'] },
  { symbol: 'ANT', name: 'Anthropic', sector: '科技软件硬件', capTier: 900, chain: '前沿大模型', isRecentIpo: true, ipoNote: '2026年11月 Nasdaq 上市', focus3: ['Claude API 与企业级 Coding / Agent 订阅 ARR 增速', '推理毛利率改善幅度与算力采购成本（AWS/GCP/自建）控制', '上市后首份财报指引与高估值下的盈利时间表'] },
  { symbol: 'LLY', name: '礼来', sector: '医疗与减肥药', capTier: 780, chain: 'GLP-1创新药', focus3: ['减肥与降糖双靶点药物产能释放与处方量', '口服小分子减肥药临床与审批节点', '医保与商保目录谈判对净药价的影响'] },
  { symbol: 'WMT', name: '沃尔玛', sector: '必选日常消费', capTier: 740, chain: '北美零售龙头', focus3: ['美国同店销售增速与中高收入客群流入情况', '电商与零售媒体广告带来的利润率抬升', '关税与供应链成本向终端转嫁能力'] },
  { symbol: 'JPM', name: '摩根大通', sector: '金融与银行', capTier: 710, chain: '华尔街大行', focus3: ['全年净利息收入（NII）指引修正', '信用卡与商业地产坏账拨备计提变化', '投行并购与股票承销费用回暖力度'] },
  { symbol: 'ORCL', name: '甲骨文', sector: '科技软件硬件', capTier: 520, chain: '云与AI集群', focus3: ['剩余履约义务（RPO/在手未确认云订单）同比增速', 'OCI AI 训练集群机房交付与电力配套进度', '高资本开支下的债务杠杆与利润率平衡'] },
  { symbol: 'COST', name: '好市多', sector: '必选日常消费', capTier: 430, chain: '会员制零售', focus3: ['北美与全球会员续费率（常年 90%+）及提价红利', '剔除汽油与汇率后的核心同店客流增长', '高估值下市场对增速放缓的容忍度'] },
  { symbol: 'NFLX', name: '奈飞', sector: '通信与互联网', capTier: 410, chain: '流媒体龙头', focus3: ['含广告低价套餐的活跃用户增长与 ARPU 提升', '体育赛事直播与爆款剧集投入产出比', '营业利润率指引与自由现金流回购节奏'] },
  { symbol: 'PLTR', name: 'Palantir', sector: '科技软件硬件', capTier: 380, chain: 'AI决策软件', focus3: ['美国商业客户数量与 AIP 签单转化率', '国防与政府大单续约节奏', '极高估值倍数下营收增速能否维持加速'] },
  { symbol: 'CRM', name: '赛富时', sector: '科技软件硬件', capTier: 300, chain: '企业级SaaS', focus3: ['Agentforce AI 智能体商业化签约与实际创收', '短期剩余履约义务（cRPO）增速是否企稳', '营业利润率扩张与分红回购回报'] },
  { symbol: 'ASML', name: '阿斯麦', sector: '半导体与AI算力', capTier: 290, chain: '光刻设备垄断', focus3: ['季度新增订单额（Net Bookings），尤其是 EUV 占比', '台积电与存储大厂扩产设备交付指引', '出口管制下各地区营收结构变化'] },
  { symbol: 'AMD', name: '超威半导体', sector: '半导体与AI算力', capTier: 260, chain: 'AI算力芯片', focus3: ['MI 系列数据中心 GPU 全年收入指引上修幅度', '服务器 CPU 抢占份额进度', 'PC 客户端与传统嵌入式业务复苏斜率'] },
  { symbol: 'CSCO', name: '思科', sector: '科技软件硬件', capTier: 245, chain: 'AI网络与安全', focus3: ['超大规模云厂商的 AI 后端网络订单额', '企业园区网补库节奏', 'Splunk 整合后的安全订阅经常性收入占比'] },
  { symbol: 'NOW', name: 'ServiceNow', sector: '科技软件硬件', capTier: 220, chain: '企业级SaaS', focus3: ['Pro Plus AI 套件在大型企业中的加购溢价', '订阅收入增速能否稳在 20%+ 区间', '大客户续约率与合同金额增长'] },
  { symbol: 'ARM', name: 'Arm', sector: '半导体与AI算力', capTier: 155, chain: '芯片IP架构', focus3: ['v9 架构渗透带来的版税率提升效应', '云厂商自研 ARM 服务器 CPU 出货放量', '授权收入季度波动风险'] },
  { symbol: 'UBER', name: '优步', sector: '科技软件硬件', capTier: 155, chain: '出行与即时配送', focus3: ['网约车与外卖总订单额增速', 'Robotaxi 无人驾驶车队合作进展', 'EBITDA 利润释放与股票回购执行进度'] },
  { symbol: 'SHOP', name: 'Shopify', sector: '科技软件硬件', capTier: 145, chain: '独立站电商基建', focus3: ['商品交易总额（GMV）与支付渗透率', '向线下大型零售品牌拓展的企业级客单价', '自由现金流利润率稳定性'] },
  { symbol: 'MU', name: '美光科技', sector: '半导体与AI算力', capTier: 135, chain: 'HBM高带宽存储', focus3: ['HBM 产能售罄情况与良率爬坡', '传统消费电子 DRAM/NAND 现货价格拐点', '重资产扩产周期下的毛利率判断'] },
  { symbol: 'PANW', name: '派拓网络', sector: '科技软件硬件', capTier: 130, chain: '网络安全', focus3: ['平台化打包策略下的下一代安全 ARR 增速', '大客户剩余履约义务（RPO）增长稳健度', '企业 IT 安全预算优先级变化'] },
  { symbol: 'GEV', name: 'GE Vernova', sector: '公用事业与电力', capTier: 120, chain: '燃气轮机与电网', focus3: ['AI 数据中心拉动的重型燃气轮机排产与提价能力', '电网变压器与电气化设备积压订单消化速度', '风电业务减亏扭亏进展'] },
  { symbol: 'CRWD', name: 'CrowdStrike', sector: '科技软件硬件', capTier: 105, chain: '网络安全', focus3: ['年度经常性收入（ARR）净新增额恢复斜率', '大客户续约留存与模块增购率', '云安全与身份保护新模块渗透率'] },
  { symbol: 'INTC', name: '英特尔', sector: '半导体与AI算力', capTier: 105, chain: 'IDM芯片制造', focus3: ['先进制程（18A/14A）良率与外部代工大客户实质签约', '传统数据中心与 PC CPU 份额止血情况', '降本重组后的自由现金流与政府补贴落地'] },
  { symbol: 'MRVL', name: '迈威尔科技', sector: '半导体与AI算力', capTier: 95, chain: '光互连与定制芯片', focus3: ['云大厂定制 AI ASIC 量产爬坡贡献', '800G/1.6T 光模块 DSP 芯片出货景气度', '传统电信与企业网存储业务复苏情况'] },
  { symbol: 'COIN', name: 'Coinbase', sector: '金融与银行', capTier: 75, chain: '加密资产交易所', focus3: ['加密市场波动率驱动的现货与衍生品交易佣金', 'USDC 稳定币利息分成与托管订阅收入占比', '监管政策与机构托管资金流入规模'] },
  { symbol: 'SMCI', name: '超微电脑', sector: '半导体与AI算力', capTier: 30, chain: 'AI液冷服务器', focus3: ['液冷机柜在高功耗 GPU 数据中心中的交付份额', '服务器组装价格战下的毛利率保卫战', '内控合规稳定性与大客户订单份额'] }
];

export const ALL_SYMBOLS_MAP = new Map([
  ...INDICES.map((x) => [x.symbol, { ...x, kind: 'index' }]),
  ...SECTORS.map((x) => [x.symbol, { ...x, kind: 'sector' }]),
  ...STOCKS.map((x) => [x.symbol, { ...x, kind: 'stock' }])
]);
