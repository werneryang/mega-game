// Compare the browser engine against independent native phase 2 fixtures.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { advance, arm, trading } from "./web/engine.mjs";
import { join, plan } from "./web/resident.mjs";
function read(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}
const { seed, routes } = JSON.parse(read("./web/routes.json"));
const evidence = JSON.parse(read("../phase2/data/acceptance.json"));
const s = advance(structuredClone(seed), 365, routes);
const lines = read("../phase2/data/year.csv").trim().split(/\r?\n/).slice(1);
assert.equal(lines.length, s.tape.length);
for (const [i, r] of s.tape.entries()) {
  assert.deepEqual(
    [
      r.day,
      r.received,
      r.grain,
      r.sold,
      r.wages,
      r.spend,
      ...r.profits,
      ...r.price,
      ...r.volume,
    ],
    lines[i].split(",").map(Number),
    "Day " + r.day,
  );
}
assert.deepEqual(arm(0, s, 0).totals, evidence.year);
const base = advance(structuredClone(seed), 30, routes);
for (const name of ["control", "outage"]) {
  const world = structuredClone(base);
  if (name === "outage") world.stops.push([31, 61]);
  advance(world, 30, routes);
  assert.deepEqual(arm(0, world, 30).totals, evidence.comparison[name]);
}
const custom = advance(structuredClone(base), 5, routes);
custom.stops.push([36, 51]);
advance(custom, 35, routes);
assert.ok(custom.tape.slice(36, 50).every((r) => r.halted && r.received === 0));
assert.ok(custom.tape.slice(50).some((r) => !r.halted && r.received > 0));
let w = trading(structuredClone(base), { op: "open" }, routes);
const act = (op, args = {}) => {
  w = trading(structuredClone(w), { op, ...args }, routes);
};
const get = () => w.live.report;
const buy = { j: 0, buy: true, qty: 3, limit: 4100 };
act("order", buy);
assert.equal(get().account.frozen, 12300);
assert.throws(() => act("order", { ...buy, qty: 2000 }));
assert.throws(() => act("order", { ...buy, buy: false }));
act("cancel", { id: get().orders.find((o) => o.who === 0).id });
assert.equal(get().account.frozen, 0);
const [limit, qty] = get().quotes[0].bids[0];
act("order", { j: 0, buy: false, limit, qty: qty + 1 });
const partial = get().orders.at(-1);
assert.equal(partial.filled, qty);
assert.equal(partial.left, 1);
act("cancel", { id: partial.id });
act("order", { ...buy, qty: 1, limit: get().quotes[0].band[1] });
const resumed = JSON.parse(JSON.stringify(w));
act("close");
let hourly = resumed;
while (hourly.live) hourly = trading(hourly, { op: "hour" }, routes);
assert.deepEqual(hourly, w);
assert.equal(w.exchange.account.frozen, 0);
assert.equal(w.people[0].shares[0], 20 - qty + 1);
assert.equal(
  w.cash.reduce((x, y) => x + y),
  seed.supply,
);
console.log(
  "PASS: 365 daily rows, paired experiment, custom route, risk limits, fills, cancellation, replay and cash.",
);

function residentTest() {
  let city = structuredClone(base);
  const custom = {
    name: "小河",
    home: 5,
    style: 1,
    risk: 65,
    skin: 1,
    hair: 0,
    shirt: 3,
  };
  assert.throws(() =>
    join(city, { id: 1, custom: { ...custom, name: "<bad>" } }),
  );
  join(city, { id: 1, custom });
  assert.equal(city.people[1].name, "小河");
  assert.deepEqual(city.cash, base.cash);
  assert.equal(city.exchange.account.cash, city.cash[1]);
  assert.throws(() => join(city, { id: 3 }));
  const choice = { work: false, food: false, service: true, visit: 2 };
  assert.throws(() => plan(city, { plan: { ...choice, visit: 1 } }));
  plan(city, { plan: choice });
  city = trading(city, { op: "open" }, routes);
  assert.throws(() => plan(city, { plan: null }));
  assert.equal(city.live.report.account.cash, base.cash[1] - 950);
  assert.equal(city.role.log.length, 0);
  city = trading(
    city,
    {
      op: "order",
      j: 0,
      buy: true,
      qty: 1,
      limit: city.live.report.quotes[0].band[1],
    },
    routes,
  );
  city = trading(city, { op: "close" }, routes);
  assert.equal(city.role.plan, null);
  assert.deepEqual(city.role.log[0].plan, choice);
  assert.equal(city.people[1].friend, 2);
  assert.equal(city.people[1].spend, 950);
  assert.equal(city.firms[1].payroll, 19 * 2100);
  assert.equal(city.tape.at(-1).sold, 99);
  assert.equal(city.investor.history[0].orders[0].who, 1);
  assert.equal(city.people[1].shares[0], base.people[1].shares[0] + 1);
  assert.equal(city.role.log[0].fills, 1);
  advance(city, 1, routes);
  assert.equal(city.people[1].income, 2100);
  const branch = structuredClone(base);
  join(branch, { id: 99 });
  plan(branch, { plan: choice });
  branch.stops.push([31, 38]);
  advance(branch, 1, routes);
  assert.equal(branch.role.log[0].news, "粮运线临时停运");
  advance(branch, 20, routes);
  assert.equal(branch.role.log.length, 14);
  console.log(
    "PASS resident ledger, manual fills, daily choices and news sharing.",
  );
}
residentTest();
