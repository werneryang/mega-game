import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { elapsed, limit, simulateAway, settings } from "./web/offline.mjs";
import { advance } from "./web/engine.mjs";
import { initialize } from "./web/society.mjs";
import { join, plan } from "./web/resident.mjs";

const { seed, routes } = JSON.parse(
  readFileSync(new URL("./web/routes.json", import.meta.url)),
);
const mark = { time: 100, rev: 2 };
const period = elapsed(mark, 2, 10, 100 + 8 * 3600000);
assert.equal(period.days, 48);
for (const x of [
  elapsed(null, 2, 10, 1e9),
  elapsed(mark, 3, 10, 1e9),
  elapsed({ ...mark, blocked: true }, 2, 10, 1e9),
  elapsed(mark, 2, 10, 90),
  elapsed(mark, 2, 0, 1e9),
])
  assert.equal(x.days, 0);
const half = elapsed(mark, 2, 10, 300100);
assert.equal(elapsed({ ...mark, carry: half.carry }, 2, 10, 300100).days, 1);
assert.throws(() => settings(0, -2));
assert.throws(() => settings(-1, 2));
const base = initialize(advance(seed, 30, routes));
const observer = await simulateAway(base, routes, period, -1);
assert.equal(observer.report.person, undefined);
assert.deepEqual(observer.world, advance(structuredClone(base), 48, routes));
join(base, { id: 72 });
plan(base, { plan: { work: false, visit: 7, food: true, service: false } });
const before = structuredClone(base),
  id = 72;
const { world, report } = await simulateAway(base, routes, period, 2);
assert.deepEqual(before, base);
const expected = structuredClone(base);
expected.people[id].mind.goal = 2;
advance(expected, 48, routes);
expected.people[id].mind.goal = base.people[id].mind.goal;
assert.deepEqual(world, expected);
assert.equal(report.daily.length, 48);
const assets = (s) =>
  s.cash[id] + s.people[id].shares.reduce((v, n, j) => v + n * s.prices[j], 0);
assert.equal(
  assets(world) - assets(base),
  report.person.income - report.person.spend + report.person.pnl,
);
assert.equal(report.person.cash, world.cash[id] - base.cash[id]);
assert.equal(
  report.wages,
  world.tape.slice(30).reduce((n, r) => n + r.wages, 0),
);
assert.equal(report.person.visits, world.people[id].mind.visits);
base.investor.manual = true;
const long = elapsed(mark, 2, 1, 1e12);
assert.ok(long.capped && long.days === limit);
const full = await simulateAway(base, routes, long, -1);
assert.equal(full.report.person.fills, 0);
assert.equal(full.world.day, 30 + limit);
assert.equal(full.report.daily.length, limit);
console.log(
  "PASS offline clock, observer, strategy, daily totals, assets, manual account and 1008-day limit",
);
