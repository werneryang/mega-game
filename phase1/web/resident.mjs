// A role occupies a funded resident slot. Joining never creates money or shares.
import { traits } from "./society.mjs";
function number(n, lo, hi) {
  if (!Number.isInteger(n) || n < lo || n > hi) throw Error("请检查角色设定");
  return n;
}
export function join(s, m) {
  if (s.role || s.live) throw Error("当前世界无法重新入住");
  const id = number(m.id, 0, s.people.length - 1),
    p = s.people[id],
    role = { id, since: s.day, log: [], plan: null },
    c = m.custom;
  if (c != null) {
    if (
      typeof c.name !== "string" ||
      !/^[A-Za-z0-9一-鿿][A-Za-z0-9一-鿿 ·-]{0,15}$/u.test(c.name)
    )
      throw Error("请检查角色姓名");
    if (p.mind) {
      Object.assign(p.mind, { days: 0, memory: [], visits: 0 });
      for (const [k, [lo, hi]] of Object.entries(traits))
        p.mind[k] = number(c[k] === undefined ? p.mind[k] : c[k], lo, hi);
    }
    role.look = {
      hair: number(c.hair, 0, 3),
      skin: number(c.skin, 0, 3),
      shirt: number(c.shirt, 0, 3),
    };
    if (s.exchange) s.exchange.priorStyle = p.style;
    Object.assign(p, {
      name: c.name,
      home: number(c.home, 0, 6),
      style: number(c.style, 0, 3),
      risk: number(c.risk, 30, 100),
    });
  }
  s.role = role;
  if (id !== 0) {
    const shares = p.shares.slice(),
      cash = s.cash[id],
      value = shares.reduce((n, q, j) => n + q * s.prices[j], 0);
    s.investor = {
      manual: false,
      basis: value,
      gain: 0,
      since: s.day,
      history: [],
    };
    if (s.exchange)
      Object.assign(s.exchange, {
        manualOwner: 0,
        gain: 0,
        account: {
          cash,
          free: Math.max(0, cash - 50000),
          frozen: 0,
          shares,
          available: shares.slice(),
          value,
          pnl: 0,
        },
      });
  }
}
export function plan(s, m) {
  const c = m.plan;
  if (
    !s.role ||
    s.live ||
    (c !== null &&
      (!c ||
        ["work", "food", "service"].some((k) => typeof c[k] !== "boolean") ||
        c.visit === s.role.id))
  )
    throw Error("请检查日程");
  s.role.plan =
    c === null
      ? null
      : {
          work: c.work,
          food: c.food,
          service: c.service,
          visit: number(c.visit, -1, s.people.length - 1),
        };
}
export function visit(s) {
  const c = s.role?.plan;
  if (!c || c.visit < 0) return;
  const a = s.people[s.role.id],
    b = s.people[c.visit];
  a.friend = c.visit;
  if (s.signalDay && [a.aware, b.aware].includes(s.signalDay)) {
    for (const p of [a, b]) {
      Object.assign(p, { aware: s.signalDay, news: s.bulletin });
    }
  }
}
export function finishDay(s) {
  if (!s.role) return;
  const { id, log, plan } = s.role,
    p = s.people[id];
  log.unshift({
    day: s.day,
    plan,
    routine: p.mind?.memory[0] ?? null,
    income: p.income,
    spend: p.spend,
    cash: s.cash[id],
    fills: s.investor.history[0].fills.length,
    news: p.aware === s.day ? p.news : "",
  });
  log.length = Math.min(14, log.length);
  s.role.plan = null;
}
