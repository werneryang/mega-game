// The city always shows the last close. This dialog alone shows the pending day.
const venue = $("#venue");
let ticketBuy = true,
  ledgerTab = 0,
  intraday = false;
const tradeBtn = (cmd, label, v = "", cls = "") =>
  `<button type="button" data-trade="${cmd}" data-value="${v}" class="${cls}">${label}</button>`;
const clockLabel = (sec) =>
  [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, Math.floor(sec) % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const gainLabel = (n) =>
  `<span class="${n < 0 ? "down" : "up"}">${n > 0 ? "+" : ""}${px(n)}</span>`;
const liveReport = () => s.live?.report || s.exchange;
const tradeStat = (k, v) =>
  `<div><small>${k}</small><strong>${v}</strong></div>`;
function marketChart(q, prints) {
  const bars = t.slice(-30),
    items = bars.map(
      (r) =>
        r.ohlc?.[stock] || [
          r.price[stock],
          r.price[stock],
          r.price[stock],
          r.price[stock],
        ],
    );
  const legacy = bars.some((r) => !r.ohlc);
  const prices = intraday
    ? [q.prev, ...prints.map((x) => x[4])]
    : items.flatMap((x) => x.slice(0, 4));
  const lo = Math.min(...prices) - 3,
    hi = Math.max(...prices) + 3,
    y = (v) => 12 + (121 * (hi - v)) / (hi - lo);
  const n = items.length,
    dx = 386 / n,
    x = (i) => dx * (i + 0.5) + 2,
    xt = (sec) => 3 + (385 * (sec - 34200)) / 23400;
  const volumes = intraday
    ? prints.map((f) => f[3])
    : bars.map((r) => r.volume[stock]);
  const max = Math.max(1, ...volumes);
  let paths = "",
    labels = "";
  for (let i = 0; i < 4; i++) {
    const v = lo + ((hi - lo) * i) / 3;
    paths += `<path d="M2 ${y(v)}H389" stroke="#dfe9e1" stroke-dasharray="3 3"/><text x="433" text-anchor="end" y="${y(v) + 4}">${px(v)}</text>`;
  }
  if (intraday) {
    const end = xt(liveReport().minute * 60);
    let line = `M3 ${y(q.prev)}`;
    prints.forEach((f) => {
      line += ` H${xt(f[5])}V${y(f[4])}`;
      paths += `<rect x="${xt(f[5]) - 1.5}" y="${174 - (30 * f[3]) / max}" width="3" height="${(30 * f[3]) / max}" fill="#62aa8f"><title>${clockLabel(f[5])} · ${f[3]}${L(" 股", " sh")} × ${px(f[4])}</title></rect>`;
    });
    paths += `<path d="${line} H${end}V135H3Z" fill="url(#fog)"/><path d="${line} H${end}" fill="none" stroke="#17835f" stroke-width="2"/><circle cx="${end}" cy="${y(q.last)}" r="3.5" fill="#16845e"/>`;
    labels = ["09:30", "12:45", "16:00"];
  } else {
    items.forEach(([o, h, l, c], i) => {
      const color = c >= o ? "#22936c" : "#ce6954",
        w = dx * 0.6;
      const tip = bars[i].ohlc
        ? `${L("开 ", "O ")}${px(o)}${L(" 高 ", " H ")}${px(h)}${L(" 低 ", " L ")}${px(l)} ${L("收 ", "C ")}${px(c)}`
        : `${L("收 ", "C ")}${px(c)}`;
      paths += `<g fill="${color}"><title>${L("第 ", "Day ")}${bars[i].day}${L(" 天", "")} · ${tip} · ${volumes[i]}${L(" 股", " sh")}</title><path d="M${x(i)} ${y(h)}V${y(l)}" stroke="${color}"/><rect x="${x(i) - w / 2}" y="${Math.min(y(o), y(c))}" width="${w}" height="${Math.max(1, Math.abs(y(c) - y(o)))}"/><rect x="${x(i) - w / 2}" y="${174 - (30 * volumes[i]) / max}" width="${w}" height="${(30 * volumes[i]) / max}" opacity=".5"/></g>`;
    });
    if (legacy)
      paths += `<polyline points="${items.map((r, i) => x(i) + "," + y(r[3])).join(" ")}" stroke="#639e8a" fill="none" stroke-width="1.6"/>`;
    labels = [0, Math.floor(n / 2), n - 1].map((i) => "D" + bars[i].day);
  }
  return `<svg viewBox="0 0 438 196" class="marketPlot" role="img" aria-label="${intraday ? L("分时成交价", "Intraday prices") : L("近30日行情", "30-day prices")}${L("与成交量", " and volume")}">
  <defs><linearGradient id="fog" x2="0" y2="1"><stop stop-color="#8fdbac" stop-opacity=".5"/><stop offset="100%" stop-color="#8fdbac" stop-opacity=".04"/></linearGradient></defs>
  ${paths}<text x="433" y="172" text-anchor="end">${L("股", "sh")}</text>${labels.map((str, i) => `<text x="${[2, 195, 389][i]}" text-anchor="${["start", "middle", "end"][i]}" y="191">${str}</text>`).join("")}</svg>
  <small>${intraday ? (prints.length ? L("按逐笔成交价绘制，下方为成交量", "Trade prices with volume below") : L("暂无成交，沿用前收盘价", "No trades yet. Showing the previous close.")) : legacy ? L("旧存档仅有收盘价，新交易日显示日 K 线", "Older saves have closing prices only. New days show candles.") : L("截至第 ", "Through day ") + s.day + L(" 天收盘 · 下方为成交量", " · Volume below")}</small>`;
}
function depth(q) {
  const max = Math.max(...[...q.bids, ...q.asks].map((x) => x[1]), 1);
  function level(buy, i) {
    const item = (buy ? q.bids : q.asks)[i];
    const line = `<span>${buy ? L("买", "Bid ") : L("卖", "Ask ")}${i + 1}</span><b class="${buy ? "up" : "down"}">${item ? px(item[0]) : "—"}</b><span>${item ? item[1] : "—"}</span>`;
    if (!item) return `<div class="level">${line}</div>`;
    return `<button class="level" style="background:linear-gradient(to left,${buy ? "#e5f5ea" : "#fcece6"} ${(item[1] * 80) / max}%,transparent 0)" data-trade="price" data-value="${item[0]}">${line}</button>`;
  }
  const spread =
    q.asks.length && q.bids.length ? px(q.asks[0][0] - q.bids[0][0]) : "—";
  return `<div class="space"><h3>${L("五档盘口", "Order book")}</h3><small>${L("股", "sh")}</small></div>${[4, 3, 2, 1, 0].map((i) => level(false, i)).join("")}<div class="space mid"><small>${s.live ? L("买卖价差", "Spread") : L("收盘已清空", "Book cleared")}</small><b>${spread}</b></div>${[0, 1, 2, 3, 4].map((i) => level(true, i)).join("")}`;
}
function strategyFlows(report, fills) {
  const names = report?.manual ? [...styles, L("手动", "Manual")] : styles;
  const strategy = (i) =>
    report?.manual && i === (report.manualOwner ?? playerId())
      ? 4
      : i === playerId()
        ? (report?.priorStyle ?? s.people[i].style)
        : s.people[i].style;
  return names.map((name, k) => {
    let buys = 0,
      sells = 0,
      flow = 0;
    for (const [j, b, a, qty, price] of fills) {
      if (j !== stock) continue;
      if (strategy(b) === k) {
        buys += qty;
        flow -= qty * price;
      }
      if (strategy(a) === k) {
        sells += qty;
        flow += qty * price;
      }
    }
    return `<div class="tradeLine"><b>${name} · ${codes[stock]}</b><span>${L("买", "Bought")} ${buys} / ${L("卖", "Sold")} ${sells} ${L("股　现金净流入", "· Net cash")} ${gainLabel(flow)}</span></div>`;
  });
}
function ledger(report) {
  const mine =
    report?.orders.filter((o) => o.who === playerId()).reverse() || [];
  const orderLine = (o) =>
    `<div class="tradeLine"><span>${clockLabel(o.time)} · ${codes[o.j]} <b class="${o.buy ? "up" : "down"}">${o.buy ? L("买", "Buy") : L("卖", "Sell")}</b> ${o.qty}${L(" 股", " sh")} × ${px(o.limit)}</span><span>${displayText(o.state)} · ${L("成交 " + o.filled + " 股", o.filled + " of " + o.qty)}${o.filled ? L(" · 均价 ", " · Avg ") + px(o.amount / o.filled) : ""}${o.left ? tradeBtn("cancel", L("撤单", "Cancel"), o.id, "withdraw") : ""}</span></div>`;
  const fillLine = (f) =>
    `<div class="tradeLine"><span>${f[5] ? clockLabel(f[5]) + " · " : ""}${codes[f[0]]} · ${s.people[f[1]].name} ${L("买 ←", "←")} ${s.people[f[2]].name}${L(" 卖", "")}</span><b>${f[3]}${L(" 股", " sh")} × ${px(f[4])}</b></div>`;
  const fills = (report?.fills || s.trades).slice().reverse();
  const body =
    ledgerTab === 0
      ? mine.map(orderLine)
      : ledgerTab === 1
        ? fills.filter((f) => f[0] === stock).map(fillLine)
        : ledgerTab === 2
          ? s.investor.history.map(
              (r) =>
                `<details><summary>${L("第 ", "Day ")}${r.day}${L(" 天", "")} · ${r.manual ? L("手动", "Manual") : L("自动", "Auto")} · ${r.orders.length}${L(" 笔委托 / ", r.orders.length === 1 ? " order / " : " orders / ")}${r.fills.length}${L(" 笔成交　", r.fills.length === 1 ? " fill · " : " fills · ")}${gainLabel(r.pnl)}</summary>${r.orders.map(orderLine).join("")}${r.fills.map(fillLine).join("") || L("<small>当日无成交</small>", "<small>No trades today</small>")}</details>`,
            )
          : ledgerTab === 3
            ? fills
                .filter((f) => f[1] === playerId() || f[2] === playerId())
                .map(fillLine)
            : strategyFlows(report, fills);
  return `<div class="ledgerTabs">${[L("我的委托", "Orders"), codes[stock] + L(" 成交", " trades"), L("账户历史", "History"), L("我的成交", "My fills"), L("策略分布", "Strategies")].map((n, i) => tradeBtn("ledger", n, i, i === ledgerTab ? "selected" : "")).join("")}</div><div class="ledgerBody">${body.join("") || `<div class="emptyTrades">${L("暂无记录", "No activity yet")}</div>`}</div>`;
}
function renderMarket(note = "") {
  if (!liveReport()) intraday = false;
  const report = liveReport(),
    open = !!s.live,
    inv = s.investor,
    manual = inv.manual;
  const q = report?.quotes[stock] || {
    prev: t.at(-2).price[stock],
    last: s.prices[stock],
    volume: last.volume[stock],
    asks: [],
    bids: [],
  };
  const a = report?.account || {
    cash: s.cash[playerId()],
    shares: s.people[playerId()].shares,
    value: inv.basis,
    free: Math.max(0, s.cash[playerId()] - 50000),
    frozen: 0,
  };
  const change = (q.last / q.prev) * 100 - 100;
  const when = open
    ? `${L("第 ", "Day ")}${report.day}${L(" 天", "")} · ${clockLabel(report.minute * 60).slice(0, 5)}`
    : `${L("第 ", "Day ")}${s.day}${L(" 天", "")} · ${L("已收盘", "Closed")}`;
  const hours = open
    ? (report.minute < 930 ? tradeBtn("hour", L("+1 小时", "+1 hr")) : "") +
      tradeBtn("close", L("收盘结算", "Close session"), "", "settle")
    : "";
  const prints = report?.fills.filter((f) => f[0] === stock) || [];
  const ticket = open
    ? `<div class="sidePick">${tradeBtn("buy", L("买入", "Buy"), "", ticketBuy ? "buyActive" : "")}${tradeBtn("sell", L("卖出", "Sell"), "", ticketBuy ? "" : "sellActive")}</div>
 <form id="ticket"><label>${L("限价", "Price")}<input id="limit" type="number" step=".01" min="${px(q.band[0])}" max="${px(q.band[1])}" value="${px(q.last)}" required></label>
 <label>${L("股数", "Shares")}<input id="size" type="number" min="1" max="2000" step="1" value="1" required></label>
 <small>${L("限价区间　", "Range ")}${q.band.map(px).join(" – ")}</small>
 <div class="space estimate"><small>${L("委托金额", "Order value")}</small><b id="cost"></b></div>
 <button id="sendOrder" class="${ticketBuy ? "buyActive" : "sellActive"}">${L("限价", "Limit ")}${ticketBuy ? L("买入", "Buy") : L("卖出", "Sell")} ${codes[stock]}</button>
 <small>${L("当日有效 · 可卖 ", "Day order · Can sell ")}${a.available[stock]}${L(" 股", " sh")}</small></form>`
    : `<h3>${manual ? L("手动交易", "Manual trading") : L("投资者模式", "Investor mode")}</h3><p>${manual ? L("当前由你管理账户。直接推进城市时间会保留持仓，不会自动下单。", "You control this account. Advancing the city keeps your positions without sending automatic orders. ") : L("接管此账户，沿用现有现金与持仓，暂停自动下单。", "Trade with this account’s cash and shares. Automatic orders will pause. ")}${L("次日从 09:30 开市，首次停在 10:30。", "The next session opens at 09:30 and pauses at 10:30.")}</p>
 ${tradeBtn("open", manual ? L("进入次日交易", "Trade next day") : L("接管并进入次日交易", "Take over and trade"), "", "enterMarket")}
 ${manual ? tradeBtn("release", L("恢复自动交易", "Resume auto trading"), "", "restore") : ""}`;
  venue.innerHTML = `<div class="venueTop"><h2>${ico("stock", 20)} ${L("河湾证券交易所", "Riverbend Exchange")}</h2><button class="venueLanguage" data-trade="language" lang="${L("en", "zh-CN")}" title="${$("#language").title}">${$("#language").textContent}</button><div class="venueTime">${when}</div><div class="venueActions">${hours}${tradeBtn("dismiss", "✕", "", "dismiss")}</div></div>
 <div class="venueBody"><div class="portfolio"><div><small>${s.people[playerId()].name} · ${manual ? L("手动", "Manual") : L("自动", "Auto")}</small><strong>${L("总资产 ", "Assets ")}${money(a.cash + a.value)}</strong></div>
 ${tradeStat(L("证券市值", "Holdings"), money(a.value))}${tradeStat(L("可买金额", "Buying power"), money(a.free))}${tradeStat(L("挂单冻结", "Reserved"), money(a.frozen))}${tradeStat(L("当日盈亏", "Daily P&L"), report ? gainLabel(a.pnl) : "—")}${tradeStat(L("累计交易盈亏", "Total P&L"), gainLabel(report?.gain || 0))}</div>
 <div class="board"><section class="ticker"><div class="space tickerTop"><div class="pickStock">${codes.map((c, i) => tradeBtn("ticker", firms[2 - i] + " " + c, i, i === stock ? "selected" : "")).join("")}</div>
 <div class="viewPick">${report ? tradeBtn("intra", L("分时", "Intraday"), "", intraday ? "selected" : "") : ""}${tradeBtn("days", L("日线", "Daily"), "", intraday ? "" : "selected")}</div></div>
 <div class="lastPrice"><b>${px(q.last)}</b><span class="${change < 0 ? "down" : "up"}">${change > 0 ? "+" : ""}${change.toFixed(2)}%</span><small>${L("前收 ", "Prev ")}${px(q.prev)} · ${q.volume}${L(" 股", " sh")}</small></div>
 ${marketChart(q, prints)}
 <div class="quoteStats">${[L("开盘", "Open"), L("最高", "High"), L("最低", "Low"), L("成交均价", "Avg price")].map((k, i) => tradeStat(k, q.volume && report ? px([q.open, q.high, q.low, q.amount / q.volume][i]) : "—")).join("")}</div></section>
 <section class="book">${depth(q)}</section>
 <section class="ticketBox">${ticket}<div class="positions">${codes.map((c, i) => `<div class="space"><small>${c} · ${a.shares[i]}${L(" 股", " sh")}</small><b>${money(a.shares[i] * (report?.quotes[i].last ?? s.prices[i]))}</b></div>`).join("")}</div></section></div>
 <div class="tradeHelp"><span id="tradeNote" role="status"></span><small>${L("现金 ", "Cash ")}${money(a.cash)}${L(" · 预留生活费 500 · 累计自第 ", " · Reserve 500 · P&L since D")}${inv.since}${L(" 天收盘起 · 虚拟币", " · Virtual currency")}</small></div>
 <section id="tradeLog">${ledger(report)}</section></div>`;
  $("#tradeNote").textContent =
    note ||
    (open
      ? L(
          "点选盘口可填价。离开后保留盘中进度，收盘后更新城市。",
          "Click a quote to set the limit. Progress is saved. The city updates at the close.",
        )
      : "ABIDES-NG · 09:30 – 16:00");
  estimateCost();
}
function estimateCost() {
  if (!$("#ticket")) return;
  const price = Math.round($("#limit").valueAsNumber * 100),
    qty = $("#size").valueAsNumber;
  const cost = price * qty,
    a = liveReport().account;
  const short = ticketBuy ? cost > a.free : qty > a.available[stock];
  $("#cost").textContent = short
    ? ticketBuy
      ? L("余额不足", "Insufficient cash")
      : L("持仓不足", "Not enough shares")
    : Number.isFinite(cost)
      ? money(cost)
      : "—";
  $("#sendOrder").disabled = short;
}
async function showMarket(note = "") {
  if (!(await act("pause"))) return;
  ledgerTab = 0;
  ticketBuy = true;
  intraday = !!s.live;
  renderMarket(note);
  venue.showModal();
  venue.scrollTop = 0;
}
async function tradingAction(op, payload = {}) {
  if (busy) return;
  const before = s.live;
  const result = await act(op, { ...payload, revision: data.revision });
  if (!result) {
    const message = $("#tradeNote").textContent;
    if (await act()) renderMarket(message);
    return;
  }
  let note = "";
  if (op === "order") {
    ledgerTab = 0;
    const o = liveReport()
      .orders.filter((o) => o.who === playerId())
      .at(-1);
    note = `#${o.id} ${displayText(o.state)} · ${L("成交 " + o.filled + " 股，挂单 " + o.left + " 股", o.filled + " of " + o.qty + " · Remaining " + o.left)}`;
  } else if (op === "cancel")
    note = L(
      "撤单成功，已释放剩余冻结",
      "Order canceled. Remaining cash or shares released.",
    );
  else if (op === "open") {
    intraday = true;
    ledgerTab = 0;
    note = L(
      "已接管账户 · 点击盘口填价，委托当日有效",
      "Manual trading · Click a quote to set your price. Orders expire at the close.",
    );
  } else if (op === "release")
    note = L("已恢复自动交易", "Automatic trading resumed.");
  else if (before && !s.live)
    note = L(
      "已收盘 · 未成交委托已到期，账户保留手动模式",
      "Market closed. Open orders expired. Manual trading stays on.",
    );
  renderMarket(note);
}
venue.oninput = estimateCost;
venue.onsubmit = (e) => {
  e.preventDefault();
  tradingAction("order", {
    j: stock,
    buy: ticketBuy,
    limit: Math.round($("#limit").valueAsNumber * 100),
    qty: $("#size").valueAsNumber,
  });
};
venue.onclick = (e) => {
  const b = e.target.closest("[data-trade]");
  if (!b || busy) return;
  const op = b.dataset.trade,
    v = Number(b.dataset.value);
  if (op === "language") {
    const limit = $("#limit")?.value,
      size = $("#size")?.value;
    const pos = venue.scrollTop;
    switchLanguage();
    renderMarket();
    if ($("#ticket")) {
      $("#limit").value = limit;
      $("#size").value = size;
      estimateCost();
    }
    venue.scrollTop = pos;
    return;
  }
  if (op === "dismiss") {
    venue.close();
    return;
  }
  if (op === "ledger") {
    ledgerTab = v;
    $("#tradeLog").innerHTML = ledger(liveReport());
    return;
  }
  if (op === "price") {
    $("#limit").value = px(v);
    estimateCost();
    return;
  }
  if (["open", "release", "hour", "close", "cancel"].includes(op))
    return tradingAction(op, op === "cancel" ? { id: v } : {});
  const oldLimit = $("#limit")?.value,
    oldSize = $("#size")?.value;
  if (op === "ticker") stock = v;
  if (["buy", "sell"].includes(op)) ticketBuy = op === "buy";
  if (["intra", "days"].includes(op)) intraday = op === "intra";
  renderMarket();
  if ($("#ticket") && op !== "ticker") {
    $("#limit").value = oldLimit;
    $("#size").value = oldSize;
    estimateCost();
  }
};
venue.onclose = () => render();
