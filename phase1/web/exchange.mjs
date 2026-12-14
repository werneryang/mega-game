// Browser implementation of the project's day-limit market. No broker connection.
import { Random } from "./random.mjs";
const symbols = ["MILL", "LINK"],
  base = [4200, 2850],
  reserve = 50000;
export const close = 960;
const band = (p) => [p - Math.floor(p / 10), p + Math.floor(p / 10)];
const round = (x) =>
  x % 1 === 0.5 || x % 1 === -0.5 ? 2 * Math.round(x / 2) : Math.round(x);

function plan(s) {
  const rng = new Random(900000000 + s.day + s.seed * 1000000);
  const budget = s.cash.map((v) => v - reserve),
    hist = s.tape.slice(-10),
    orders = [];
  for (const j of [0, 1]) {
    const prev = s.prices[j],
      past = hist[0].price[j],
      [lo, hi] = band(prev);
    const earnings =
      hist.reduce((sum, r) => sum + r.profits[2 - j], 0) / hist.length;
    const fair = round(
      base[j] * (1 + Math.max(-0.45, Math.min(0.3, earnings / 95000))),
    );
    for (const [rank, i] of rng.shuffled(100).entries()) {
      const p = s.people[i];
      const news =
        p.aware === s.signalDay && s.signalDay > 0
          ? s.signal * Math.max(0, 1 - (s.day - s.signalDay) / 20)
          : 0;
      const info = round(base[j] * news * (j ? 0.15 : 0.08));
      const bias = [
        (fair - prev) * 0.32,
        (prev - past) * 0.28 + info * 0.2,
        (fair - prev) * 0.1 + info,
        (past - prev) * 0.28 + (fair - prev) * 0.14,
      ][p.style];
      const jitter = rng.gaussian() * Math.max(8, prev * 0.022),
        draw = rng.draw();
      let qty = 1 + rng.below(3);
      if (i === (s.role?.id ?? 0) && s.investor.manual) continue;
      if (draw > (p.mind?.activity ?? p.risk) / 220) {
        p.reason[j] = "观望";
        continue;
      }
      const val = bias + jitter + (20 - p.shares[j]) * 1.5,
        buy = val > 0;
      const limit = Math.min(
        hi,
        Math.max(
          100,
          lo,
          round(prev + val * 0.45 + (buy ? -1 : 1) * prev * 0.009),
        ),
      );
      qty = Math.min(qty, buy ? Math.floor(budget[i] / limit) : p.shares[j]);
      if (qty <= 0) {
        p.reason[j] = buy ? "保留生活费" : "无可售持仓";
        continue;
      }
      if (buy) budget[i] -= limit * qty;
      p.reason[j] =
        (buy ? "买入" : "卖出") +
        " " +
        qty +
        " 股 · 限价 " +
        (limit / 100).toFixed(2);
      orders.push({
        who: i,
        id: s.day * 1000 + j * 100 + i,
        j,
        buy,
        limit,
        qty,
        time: 570 * 60 + (rank * 2 + j) * 117 + 2,
      });
    }
  }
  return orders;
}

function levels(side) {
  const totals = new Map();
  for (const o of side)
    totals.set(o.limit, (totals.get(o.limit) || 0) + o.left);
  return [...totals].slice(0, 5);
}

export function execute(s, pay, session) {
  const actor = s.role?.id ?? 0;
  const { minute, commands } = session || { minute: close, commands: [] };
  const events = plan(s).filter((o) => o.time < minute * 60);
  for (const c of commands)
    events.push({ ...c, who: actor, time: c.minute * 60 });
  const books = symbols.map(() => [[], []]),
    orders = [],
    fills = [];
  for (const event of events.sort((a, b) => a.time - b.time)) {
    if (event.cancel) {
      const o = orders.find(
        (x) => x.id === event.cancel && x.left && x.who === actor,
      );
      if (!o) throw Error("该委托不可撤销");
      const side = books[o.j][Number(o.buy)];
      side.splice(side.indexOf(o), 1);
      o.left = 0;
      o.state = "已撤单";
      continue;
    }
    const o = {
      ...event,
      left: event.qty,
      amount: 0,
      filled: 0,
      state: "已挂单",
    };
    orders.push(o);
    const { j, buy, limit, time } = o,
      other = books[j][Number(!buy)],
      own = books[j][Number(buy)];
    while (
      o.left &&
      other.length &&
      (buy ? limit >= other[0].limit : limit <= other[0].limit)
    ) {
      const maker = other[0],
        price = maker.limit,
        qty = Math.min(o.left, maker.left);
      const [bid, ask] = buy ? [o, maker] : [maker, o];
      if (bid.who === ask.who || s.people[ask.who].shares[j] < qty)
        throw Error("Invalid counterparty or holdings");
      pay(bid.who, ask.who, price * qty, symbols[j]);
      s.people[bid.who].shares[j] += qty;
      s.people[ask.who].shares[j] -= qty;
      for (const x of [o, maker]) {
        x.left -= qty;
        x.filled += qty;
        x.amount += price * qty;
        x.state = x.left ? "部分成交" : "已成交";
      }
      fills.push([j, bid.who, ask.who, qty, price, time, bid.id, ask.id]);
      if (!maker.left) other.shift();
    }
    // Stable sort retains time priority at an equal limit.
    if (o.left) {
      own.push(o);
      own.sort((a, b) => (buy ? b.limit - a.limit : a.limit - b.limit));
    }
  }
  if (minute === close) {
    for (const o of orders)
      if (o.left) {
        o.left = 0;
        o.state = "已过期";
      }
    for (const side of books.flat()) side.length = 0;
  }
  const quotes = s.prices.map((prev, j) => {
    const tape = fills.filter((x) => x[0] === j),
      v = tape.length ? tape.map((x) => x[4]) : [prev];
    return {
      prev,
      band: band(prev),
      open: v[0],
      high: Math.max(...v),
      low: Math.min(...v),
      last: v.at(-1),
      volume: tape.reduce((n, x) => n + x[3], 0),
      amount: tape.reduce((n, x) => n + x[3] * x[4], 0),
      bids: levels(books[j][1]),
      asks: levels(books[j][0]),
    };
  });
  s.prices = quotes.map((q) => q.last);
  const mine = orders.filter((o) => o.who === actor),
    cash = s.cash[actor],
    shares = s.people[actor].shares.slice(),
    available = shares.slice();
  let frozen = 0,
    net = 0;
  for (const o of mine) {
    if (o.buy) frozen += o.limit * o.left;
    else available[o.j] -= o.left;
    net += o.buy ? -o.amount : o.amount;
  }
  if (cash < frozen || Math.min(...available) < 0)
    throw Error("Invalid reservation");
  const value = shares.reduce((n, q, j) => n + q * s.prices[j], 0);
  const inv = s.investor,
    pnl = value - inv.basis + net;
  inv.basis = value;
  inv.gain += pnl;
  const account = {
    cash,
    frozen,
    free: Math.max(0, cash - frozen - reserve),
    shares,
    available,
    value,
    pnl,
  };
  if (inv.manual)
    s.people[actor].reason = symbols.map((_, j) => {
      const group = mine.filter((o) => o.j === j);
      return (
        "手动 · " +
        group.length +
        " 笔委托，成交 " +
        group.reduce((n, o) => n + o.filled, 0) +
        " 股"
      );
    });
  s.exchange = {
    day: s.day,
    minute,
    quotes,
    fills,
    orders,
    account,
    manual: inv.manual,
    gain: inv.gain,
  };
  s.trades = fills.map((x) => x.slice(0, 5));
  if (minute === close) {
    const entry = {
      day: s.day,
      manual: inv.manual,
      pnl,
      orders: mine,
      fills: fills.filter((x) => x[1] === actor || x[2] === actor),
    };
    if (session) entry.commands = commands;
    inv.history.unshift(entry);
    inv.history.length = Math.min(inv.history.length, 30);
  }
  const last = s.tape.at(-1);
  last.price = s.prices.slice();
  last.volume = quotes.map((q) => q.volume);
  last.ohlc = quotes.map((q) => [q.open, q.high, q.low, q.last, q.amount]);
}

export function instructions(s, m) {
  const { op } = m;
  if (!s.live) {
    if (op === "release" && s.investor.manual) {
      s.investor.manual = false;
      return null;
    }
    if (op !== "open") throw Error("请先开盘");
    s.investor.manual = true;
    return { minute: 630, commands: [] };
  }
  let { minute, commands, report } = s.live;
  const mine = report.orders.filter(
      (o) => o.who === (s.role?.id ?? 0) && o.left,
    ),
    a = report.account;
  commands = commands.slice();
  if (op === "order") {
    const { j, buy, qty, limit } = m;
    if (
      ![0, 1].includes(j) ||
      typeof buy !== "boolean" ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 2000 ||
      !Number.isInteger(limit)
    )
      throw Error("请检查证券、方向、价格和整股数量");
    const [lo, hi] = band(s.prices[j]);
    if (limit < lo || limit > hi)
      throw Error("限价超出前收盘价上下 10% 的范围");
    if (commands.filter((c) => !c.cancel).length >= 100)
      throw Error("当日最多 100 笔手动委托");
    if (buy && qty * limit > a.free)
      throw Error("可用现金不足，已扣除挂单冻结和生活费");
    if (!buy && qty > a.available[j]) throw Error("可卖股数不足");
    if (
      mine.some(
        (o) =>
          o.j === j &&
          o.buy !== buy &&
          (buy ? limit >= o.limit : limit <= o.limit),
      )
    )
      throw Error("可能与自己的挂单成交，请先撤单");
    commands.push({
      id: (s.day + 1) * 1000 + 300 + commands.length,
      minute,
      j,
      buy,
      qty,
      limit,
    });
  } else if (op === "cancel") {
    if (!mine.some((o) => o.id === m.id)) throw Error("该委托不可撤销");
    commands.push({ minute, cancel: m.id });
  } else if (op === "hour") minute = Math.min(minute + 60, close);
  else if (op === "close") minute = close;
  else throw Error("交易时段已经开启");
  return { minute, commands };
}
