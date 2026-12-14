// Compare the browser engine against independent native phase 2 fixtures.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { advance, arm, trading } from "./web/engine.mjs";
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
