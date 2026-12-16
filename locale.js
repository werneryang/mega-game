// UI preferences live in the browser. Saved world strings and checksums stay intact.
const languageKey = "market-universe.language";
let english = false;
try {
  english = localStorage.getItem(languageKey) === "en";
} catch {
  // Private browsing may disable storage. Switching still works in this tab.
}
// A language-specific directory link takes precedence over a previous visit.
const entryLanguage = new URLSearchParams(location.search).get("lang");
const linkedLanguage = ["zh", "en"].includes(entryLanguage);
if (linkedLanguage) english = entryLanguage === "en";
const L = (zh, en) => (english ? en : zh);
const companyNames = [
  "青禾农场",
  "远桥运输",
  "晨谷食品",
  "街角商店",
  "南岸工坊",
  "河湾银行",
];
const companyNamesEN = [
  "Greenfield Farm",
  "Bridge Freight",
  "Dawn Foods",
  "Corner Shop",
  "Southbank Works",
  "Riverbend Bank",
];
const strategies = ["基本面", "趋势", "消息", "逆向"];
const strategiesEN = ["Fundamental", "Trend", "News", "Contrarian"];
const districts = ["北岭", "青石镇", "云港", "南岸", "新桥", "河湾", "东林"];
const districtsEN = [
  "North Ridge",
  "Bluestone",
  "Cloudport",
  "Southbank",
  "Newbridge",
  "Riverbend",
  "Eastwood",
];
const surnames = [
  "Lin",
  "Shen",
  "Chen",
  "Zhou",
  "Xǔ",
  "Ye",
  "Jiang",
  "Han",
  "Luo",
  "Xú",
];
const givenNames = [
  "Xiaoman",
  "Qingyang",
  "Zhixia",
  "Shan",
  "Anning",
  "Baichuan",
  "Xiangnan",
  "You",
  "Xingye",
  "Zihan",
];
function romanName(i) {
  // 许 and 徐 have the same spelling without tone marks. Distinguish them.
  const family = surnames[Math.floor(i / 10)];
  return family + " " + givenNames[i % 10];
}
function matchesResident(p, i, query) {
  const normalize = (x) =>
    x
      .normalize("NFD")
      .replace(/[\u0300-\u036f\s]/g, "")
      .toLowerCase();
  const term = normalize(query);
  return [
    p.name,
    romanName(i),
    companyNames[p.job],
    companyNamesEN[p.job],
    strategies[p.style],
    strategiesEN[p.style],
    districts[p.home],
    districtsEN[p.home],
  ].some((x) => normalize(x).includes(term));
}

// Only translate the protocol fields intended for display.
const messages = {
  离线前: "Before offline progress",
  入住前: "Before move-in",
  请检查角色设定: "Check the character settings.",
  请检查角色姓名: "Check your character name.",
  当前世界无法重新入住: "Load the pre-move save to choose another character.",
  请检查日程: "Check your plans.",
  主世界: "Main world",
  初始世界: "Initial world",
  新世界: "New world",
  停运前: "Before shutdown",
  实验起点: "Experiment baseline",
  手动: "Manual",
  切换前: "Before switch",
  停运: "Shutdown",
  对照: "Control",
  盘中: "Trading",
  已挂单: "Open",
  已过期: "Expired",
  已撤单: "Canceled",
  部分成交: "Partially filled",
  已成交: "Filled",
  授信: "Credit",
  购粮: "Grain",
  运费: "Freight",
  批发: "Wholesale",
  代销结算: "Consignment",
  设备维护: "Maintenance",
  工资: "Wages",
  食品: "Food",
  服务: "Services",
  利息: "Interest",
  还本: "Repayment",
  观望: "Hold",
  保留生活费: "Keeping cash for living costs",
  无可售持仓: "No shares to sell",
  河湾晨报开刊: "Riverbend Daily launches",
  "农场至食品厂的 3 辆货车已开始运输。":
    "Three trucks have started delivering grain from the farm to the mill.",
  粮运线临时停运: "Grain deliveries suspended",
  "车队暂停发车，工厂将消耗现有库存。":
    "The fleet is idle. The mill will draw on its remaining grain.",
  粮运线恢复通行: "Grain route reopens",
  "车队恢复运行，实际到货仍需时间。":
    "The trucks are back on the road. Deliveries will take time to arrive.",
  晨谷食品缩班: "Dawn Foods cuts shifts",
  食品供应恢复: "Food supply recovers",
  "食品厂重新排满生产班次。": "The mill is back to a full shift schedule.",
  交易所周报: "Weekly market report",
  存档不存在: "Save not found.",
  存档版本或校验值不匹配: "The save version or checksum does not match.",
  "行情或世界已更新，请刷新后核对":
    "The market or world has changed. Refresh and check your order.",
  请先在交易所完成收盘: "Close the trading session first.",
  无效速度: "Invalid speed.",
  无效时长: "Invalid duration.",
  无效实验: "Invalid experiment.",
  请先推进至线路恢复: "Advance to the day freight resumes first.",
  未知操作: "Unknown action.",
  请求过长: "Request too long.",
  货运历史与存档不一致: "Freight history does not match the save.",
  请先开盘: "Start a trading session first.",
  "请检查证券、方向、价格和整股数量":
    "Check the stock, side, price and whole-share quantity.",
  "限价超出前收盘价上下 10% 的范围":
    "Price must be within 10% of the previous close.",
  "当日最多 100 笔手动委托": "Limit of 100 manual orders per day.",
  "可用现金不足，已扣除挂单冻结和生活费":
    "Insufficient cash after open orders and living expenses.",
  可卖股数不足: "Not enough shares available to sell.",
  "可能与自己的挂单成交，请先撤单":
    "Cancel your opposite order first to avoid a self-trade.",
  该委托不可撤销: "This order cannot be canceled.",
  交易时段已经开启: "The session is already open.",
  成交记录与盘中存档不一致: "Trades do not match the intraday save.",
};
const bulletinPatterns = [
  [/^食品厂收到 (\d+) 吨粮食$/, "Mill receives $1 t of grain"],
  [
    /^晨谷采购 (\d+) 吨，可加工 (\d+) 份食品。$/,
    "Dawn Foods bought $1 t of grain, enough for $2 meals.",
  ],
  [
    /^今日供应 (\d+) 份，工人按出勤领取工资。$/,
    "The mill supplied $1 meals today. Workers are paid for shifts worked.",
  ],
  [
    /^晨谷食品 ([\d.]+)，远桥运输 ([\d.]+)。今日成交 (\d+) 股。$/,
    "MILL closed at $1 and LINK at $2. Today's volume was $3 shares.",
  ],
  [/^买入 (\d+) 股 · 限价 ([\d.]+)$/, "Buy $1 at a limit of $2"],
  [/^卖出 (\d+) 股 · 限价 ([\d.]+)$/, "Sell $1 at a limit of $2"],
  [
    /^手动 · (\d+) 笔委托，成交 (\d+) 股$/,
    "Manual · Orders $1 · Shares filled $2",
  ],
  [/^交易所拒单 (.+)$/, "Order rejected $1"],
];
function displayText(text) {
  if (!english || !text) return text;
  if (Object.hasOwn(messages, text)) return messages[text];
  for (const [pattern, en] of bulletinPatterns)
    if (pattern.test(text)) return text.replace(pattern, en);
  return text;
}
function worldName(text) {
  return english ? text.replace(/[\u4e00-\u9fff]+/g, displayText) : text;
}
function displayWorld(world) {
  if (!english) return world;
  return {
    ...world,
    people: world.people.map((p, i) => ({
      ...p,
      name: world.role?.look && world.role.id === i ? p.name : romanName(i),
      reason: p.reason.map(displayText),
      news: displayText(p.news),
    })),
    firms: world.firms.map((f, i) => ({ ...f, name: companyNamesEN[i] })),
    news: world.news.map((n) => ({
      ...n,
      title: displayText(n.title),
      text: displayText(n.text),
    })),
    journal: world.journal.map(([a, b, c, k]) => [a, b, c, displayText(k)]),
  };
}
