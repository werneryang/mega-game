// The browser advances a private copy. The caller commits it and its backup together.
import { advance } from "./engine.mjs?v=city2";
export const defaultAway = { minutes: 10, goal: -1 };
export const limit = 1008;
export function settings(minutes, goal) {
  if (
    ![0, 1, 5, 10, 30, 60, 1440].includes(minutes) ||
    !Number.isInteger(goal) ||
    goal < -1 ||
    goal > 3
  )
    throw Error("Invalid offline settings");
  return { minutes, goal };
}
export function elapsed(mark, revision, minutes, now) {
  const empty = { days: 0, carry: 0 };
  if (
    !minutes ||
    !mark ||
    mark.rev !== revision ||
    mark.blocked ||
    !Number.isSafeInteger(mark.time) ||
    mark.time > now
  )
    return empty;
  const interval = minutes * 60000;
  const remainder =
    Number.isSafeInteger(mark.carry) && mark.carry >= 0 && mark.carry < interval
      ? mark.carry
      : 0;
  const ms = now - mark.time;
  const days = Math.floor((ms + remainder) / interval);
  return {
    days: Math.min(limit, days),
    carry: (ms + remainder) % interval,
    ms,
    capped: days > limit,
  };
}
export async function simulateAway(old, routes, period, goal) {
  const world = structuredClone(old),
    id = world.role?.id,
    p = world.people[id],
    m = p?.mind;
  const startGoal = m?.goal;
  if (m && goal >= 0) m.goal = goal;
  const report = {
    start: old.day,
    days: period.days,
    ms: period.ms,
    capped: period.capped,
    goal,
    prices: old.prices.slice(),
    short: 0,
    missed: 0,
    cuts: 0,
    halted: 0,
    wages: 0,
    spend: 0,
    visits: 0,
    news: [],
    daily: [],
  };
  const person = m
    ? {
        work: 0,
        visits: 0,
        income: 0,
        spend: 0,
        fills: 0,
        pnl: 0,
        cash: 0,
        skill: 0,
        mood: 0,
      }
    : null;
  for (let n = 0; n < period.days; n++) {
    if (n && n % 50 === 0)
      await new Promise((resolve) => setTimeout(resolve, 0));
    advance(world, 1, routes);
    const r = world.tape.at(-1);
    report.short += Number(r.meals < 100);
    report.missed += r.health.missed;
    report.cuts += r.health.cuts;
    report.halted += Number(r.halted);
    report.wages += r.wages;
    report.spend += r.spend;
    report.visits += r.society.visits;
    if (person) {
      const entry = m.memory[0];
      person.work += entry[2];
      person.visits += Number(entry[5] >= 0);
      person.income += p.income;
      person.spend += p.spend;
      person.fills += world.investor.history[0].fills.length;
      person.pnl += world.exchange.account.pnl;
    }
    for (const item of world.news) {
      if (item.day !== r.day) break;
      if (item.title === world.bulletin) report.news.unshift(item);
    }
    report.daily.unshift([
      r.day,
      r.society.working,
      r.society.mood,
      r.grain,
      r.society.visits,
    ]);
  }
  if (person) {
    m.goal = startGoal;
    person.cash = world.cash[id] - old.cash[id];
    person.skill = m.skill - old.people[id].mind.skill;
    person.mood = m.mood - old.people[id].mind.mood;
    report.person = person;
  }
  report.endPrices = world.prices.slice();
  report.news = report.news.slice(0, 5);
  return { world, report };
}
