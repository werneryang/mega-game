// Browser counterpart of sim.py. All transfers are integer cents.
import {
  meal,
  servicePrice,
  fullShift,
  loanLimit,
  maintenance,
  monitor,
  procurement,
} from "./economy.mjs";
import { decide, learn, socialize, wants } from "./society.mjs?v=city2";
import { visit, finishDay } from "./resident.mjs?v=away1";
import { Random } from "./random.mjs";
import { execute, instructions, close } from "./exchange.mjs?v=away1";

const names = ["青禾农场", "远桥运输", "晨谷食品", "街角商店", "南岸工坊"];
const wages = [2850, 2100, 3250, 3600, 2900];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const held = (s, day) => s.stops.some(([a, b]) => a <= day && day < b);

function route(s, routes) {
  // Day 31 experiments have exact OpenTTD traces. For other interventions,
  // freeze truck positions between delivery windows and resume the route later.
  const [a, b] = s.stops[0] || [];
  const recorded = a === 31 && routes[b - a];
  const d = s.day;
  if (!s.routeDay) s.routeDay = 0;
  if (!held(s, d - 1) || (recorded && d <= b)) s.routeDay++;
  if (recorded && d <= b) s.routeDay = d;
  const offset = s.routeDay;
  if (
    recorded &&
    offset < recorded.length &&
    (s.stops.length === 1 || d < s.stops[1][0])
  ) {
    return recorded[offset].slice();
  }
  if (held(s, d - 1)) return [d + 30, 0, ...s.route.slice(2)];
  const idx = offset > 800 ? 1 + ((offset - 1) % 800) : offset;
  const row = (
    recorded && offset < recorded.length ? recorded[offset] : routes.normal[idx]
  ).slice();
  row[0] = d + 30;
  return row;
}

function step(s, routes, session) {
  const day = ++s.day,
    { cash, people, debt } = s,
    halted = held(s, day),
    prior = s.tape.at(-1),
    active = !!people[0].mind && (session?.economy ?? true);
  s.route = route(s, routes);
  s.journal = [];
  function pay(a, b, n, k) {
    if (!Number.isSafeInteger(n) || n < 0 || n > cash[a] || a === b)
      throw Error("Invalid transfer");
    if (!n) return;
    cash[a] -= n;
    cash[b] += n;
    s.journal.push([a, b, n, k]);
  }
  function credit(i, cost) {
    const need = cost - cash[100 + i];
    if (need <= 0) return;
    const n = Math.min(
      Math.max(need, 300000),
      cash[105],
      Math.max(0, loanLimit - debt[i]),
    );
    pay(105, 100 + i, n, "授信");
    debt[i] += n;
  }
  function publish(title, text, signal) {
    s.news.unshift({ day, title, text });
    s.news.length = Math.min(40, s.news.length);
    if (signal !== undefined)
      Object.assign(s, { signal, signalDay: day, bulletin: title });
  }
  if (day === 1) publish("河湾晨报开刊", "农场至食品厂的 3 辆货车已开始运输。");
  if (held(s, day) && !prior?.halted)
    publish("粮运线临时停运", "车队暂停发车，工厂将消耗现有库存。", -1);
  if (!halted && prior?.halted)
    publish("粮运线恢复通行", "车队恢复运行，实际到货仍需时间。", 1);
  let q = s.route[1],
    extra = 0,
    wholesale = 1750,
    accepted,
    purchase;
  if (active) {
    ({ accepted, extra, wholesale, purchase } = procurement(
      s,
      q,
      halted,
      pay,
      credit,
    ));
    q += extra;
  } else {
    credit(2, q * 52000);
    accepted = Math.min(q, Math.floor(cash[102] / 52000));
    pay(102, 100, accepted * 30000, "购粮");
    pay(102, 101, accepted * 22000, "运费");
    s.grain += accepted * 50;
  }
  if (q)
    publish(
      "食品厂收到 " + q + " 吨粮食",
      "晨谷采购 " + accepted + " 吨，可加工 " + accepted * 50 + " 份食品。",
    );
  const available = Math.min(100, s.grain);
  credit(3, (active ? available : 100) * wholesale);
  const reserve = active ? wages[3] * 20 : 0;
  const prepaid = Math.min(
    available,
    Math.floor(Math.max(0, cash[103] - reserve) / wholesale),
  );
  const meals = active ? available : prepaid;
  pay(103, 102, prepaid * wholesale, "批发");
  if (!active) s.grain -= meals;
  if (meals < 100 && (!prior || prior.meals === 100))
    publish(
      "晨谷食品缩班",
      "今日供应 " + meals + " 份，工人按出勤领取工资。",
      -1,
    );
  if (meals === 100 && prior?.meals < 100 && !halted)
    publish("食品供应恢复", "食品厂重新排满生产班次。", 1);
  const loads = [
    halted ? 65 : 100,
    halted ? 30 : 100,
    25 + Math.floor(0.75 * meals),
    40 + Math.floor((60 * meals) / 100),
    100,
  ];
  const actor = s.role?.id,
    choice = s.role?.plan,
    leave = choice && !choice.work ? actor : -1;
  const choices = decide(s);
  let workshopStaff, used, consumed, jobs;
  const rates = [];
  const payroll = loads.map((load, j) => {
    const base = active ? Math.max(fullShift, wages[j]) : wages[j];
    let n = Math.floor((base * load) / 100);
    rates.push(n);
    let staff = leave >= 0 && people[leave].job === j ? 19 : 20;
    if (choices)
      staff = choices.filter((c, i) => people[i].job === j && c.work).length;
    if (j === 4) workshopStaff = staff;
    credit(j, n * staff);
    n = Math.min(n, Math.floor(cash[100 + j] / Math.max(1, staff)));
    for (let i = j; i < 100; i += 5) {
      const amount = (choices ? choices[i].work : i !== leave) ? n : 0;
      pay(100 + j, i, amount, "工资");
      people[i].income = amount;
    }
    return n * staff;
  });
  const rng = new Random(s.seed * 1000000 + day),
    aware = people.map((p) => p.aware === s.signalDay);
  let sold = 0,
    unaffordable = 0,
    services = 0;
  for (const i of rng.shuffled(100)) {
    const p = people[i];
    p.spend = 0;
    if (
      s.signalDay &&
      (p.style === 2 || aware[p.friend] || day - s.signalDay >= i % 5)
    ) {
      p.aware = s.signalDay;
      p.news = s.bulletin;
    }
    const personal = i === actor ? choice : null;
    const wantsMeal = !personal || personal.food;
    if (wantsMeal && sold < meals && cash[i] < meal) unaffordable++;
    if (wantsMeal && sold < meals && cash[i] >= meal) {
      pay(i, 103, meal, "食品");
      p.spend = meal;
      sold++;
      if (sold > prepaid) pay(103, 102, wholesale, "代销结算");
    }
    const wealth = cash[i] + sum(p.shares.map((v, j) => v * s.prices[j]));
    const appetite =
      0.14 + (0.49 * p.income) / 3250 + (0.17 * (wealth - 300000)) / 200000;
    const draw = rng.draw();
    const service = choices
      ? wants(p.mind, choices[i], draw, cash[i], active)
      : draw < appetite * (p.spend ? 1 : 0.45) && cash[i] > 65000;
    if (personal ? personal.service && cash[i] >= servicePrice : service) {
      pay(i, 104, servicePrice, "服务");
      p.spend += servicePrice;
      services++;
    }
  }
  if (choices) socialize(s, choices);
  else visit(s);
  if (active) {
    used = Math.max(prepaid, sold);
    consumed = Math.floor((s.stockCost * used) / Math.max(1, s.grain));
    s.stockCost -= consumed;
    s.grain -= used;
    jobs = maintenance(
      s,
      pay,
      workshopStaff,
      services,
      rates[4] * workshopStaff,
    );
  }
  debt.forEach((d, j) => {
    const charge = Math.min(cash[100 + j], Math.floor(d / 3000));
    pay(100 + j, 105, charge, "利息");
    s.interest[j] += charge;
    const n =
      day % 30 === 0
        ? Math.min(d, Math.max(0, cash[100 + j] - 800000), 200000)
        : 0;
    pay(100 + j, 105, n, "还本");
    debt[j] -= n;
  });
  const flows = s.journal.filter((r) => !["授信", "还本"].includes(r[3]));
  s.firms = names.map((name, i) => {
    let rev = 0,
      cost =
        i === 2
          ? active
            ? consumed - purchase
            : (meals - accepted * 50) * 1040
          : 0;
    for (const [a, b, n] of flows) {
      if (a === 100 + i) cost += n;
      if (b === 100 + i) rev += n;
    }
    return {
      name,
      rev,
      profit: rev - cost,
      payroll: payroll[i],
      cash: cash[100 + i],
      debt: debt[i],
      work: loads[i],
    };
  });
  s.tape.push({
    day,
    halted,
    received: q,
    accepted,
    meals,
    sold,
    grain: s.grain,
    profits: s.firms.map((f) => f.profit),
    wages: sum(payroll),
    spend: sold * meal + services * servicePrice,
    reach: people.filter((p) => p.aware === s.signalDay && p.aware > 0).length,
    price: s.prices.slice(),
  });
  if (active)
    Object.assign(s.tape.at(-1), { population: 100, used, wholesale });
  execute(s, pay, session);
  if (s.exchange.minute === close) {
    if (choices) learn(s, choices);
    if (active)
      monitor(
        s,
        choices,
        rates,
        extra,
        jobs,
        Math.max(0, sold - prepaid),
        unaffordable,
      );
    finishDay(s);
  }
  if (day % 7 === 0)
    publish(
      "交易所周报",
      "晨谷食品 " +
        (s.prices[0] / 100).toFixed(2) +
        "，远桥运输 " +
        (s.prices[1] / 100).toFixed(2) +
        "。今日成交 " +
        sum(s.tape.at(-1).volume) +
        " 股。",
    );
  if (
    sum(cash) !== s.supply ||
    Math.min(...cash) < 0 ||
    [0, 1].some((j) => sum(people.map((p) => p.shares[j])) !== 2000)
  )
    throw Error("Ledger mismatch");
}

export function advance(s, n, routes) {
  if (s.live) throw Error("请先在交易所完成收盘");
  for (let i = 0; i < n; i++) step(s, routes);
  return s;
}
export function trading(s, m, routes) {
  const session = instructions(s, m);
  if (!session) return s;
  session.economy = s.live ? (s.live.economy ?? false) : true;
  const past = s.live?.report.fills || [];
  s.live = null;
  const trial = structuredClone(s);
  step(trial, routes, session);
  const report = trial.exchange;
  if (
    JSON.stringify(report.fills.slice(0, past.length)) !== JSON.stringify(past)
  )
    throw Error("成交记录与盘中存档不一致");
  if (session.minute === close) return trial;
  s.live = { ...session, report };
  return s;
}
export function arm(id, s, start) {
  const series = s.tape.slice(start);
  const totals = {
    price: s.prices,
    emptyDays: series.filter((r) => !r.grain).length,
  };
  for (const k of ["received", "accepted", "sold", "wages", "spend"])
    totals[k] = sum(series.map((r) => r[k]));
  for (const k of ["profits", "volume"])
    totals[k] = series[0][k].map((_, j) => sum(series.map((r) => r[k][j])));
  return { id, totals, series };
}
