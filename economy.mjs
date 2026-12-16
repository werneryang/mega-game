// Same contracts and integer-cent arithmetic as economy.py.
export const meal = 2500,
  servicePrice = 950,
  fullShift = 3050,
  loanLimit = 5000000;
const { max, min, floor } = Math;

export function procurement(s, delivered, halted, pay, credit) {
  const n = s.people.length,
    stock = s.grain,
    cost = s.stockCost ?? stock * 1040;
  const funds = s.debt.map((d, i) => s.cash[n + i] - d);
  const quote = (seller, buyer, base) =>
    base + max(-180, min(180, floor((funds[buyer] - funds[seller]) / 10000)));
  const farm = quote(0, 2, 560),
    freight = quote(1, 2, 560),
    wholesale = quote(2, 3, 1850);
  const tonne = (farm + freight) * 50;
  const wanted = min(delivered, max(0, floor((14 * n - stock) / 50)));
  const contract = halted
    ? 0
    : min(3, max(0, Math.ceil((3 * n - stock) / 50) - wanted));
  credit(2, (wanted + contract) * tonne);
  const accepted = min(wanted + contract, floor(s.cash[n + 2] / tonne));
  pay(n + 2, n, accepted * 50 * farm, "购粮");
  pay(n + 2, n + 1, accepted * 50 * freight, "运费");
  s.grain += accepted * 50;
  s.stockCost = cost + accepted * tonne;
  return {
    accepted,
    extra: max(0, accepted - wanted),
    wholesale,
    purchase: accepted * tonne,
  };
}

export function maintenance(s, pay, staff, services, payroll) {
  const n = s.people.length,
    cash = s.cash;
  const capacity = max(0, 4 * staff - services);
  let target = payroll + floor(s.debt[4] / 3000);
  if (cash[n + 4] < 1200000) target += floor(payroll / 10);
  const gap = max(0, Math.ceil(target / servicePrice) - services);
  const jobs = min(capacity, gap);
  let left = jobs;
  for (const i of [0, 1, 2, 3].sort((a, b) => cash[n + b] - cash[n + a])) {
    const available = max(0, cash[n + i] - max(1200000, cash[n + 4]));
    const take = min(left, 12, floor(available / servicePrice));
    pay(n + i, n + 4, take * servicePrice, "设备维护");
    left -= take;
  }
  return jobs - left;
}

export function monitor(
  s,
  choices,
  rates,
  extra,
  jobs,
  consigned,
  unaffordable,
) {
  const today = s.tape.at(-1),
    prior = s.tape.at(-2)?.health;
  const filled = new Set(s.trades.flatMap((x) => x.slice(1, 3)));
  let missed = 0,
    cuts = 0,
    idle = 0;
  s.people.forEach((p, i) => {
    p.idleDays = filled.has(i) ? 0 : (p.idleDays ?? 0) + 1;
    if (p.idleDays >= 30) idle++;
    if (choices[i].food && p.spend < meal) missed++;
    if (choices[i].work && p.income < rates[p.job]) cuts++;
  });
  today.health = {
    missed,
    unaffordable,
    outage: !today.sold && missed ? (prior?.outage ?? 0) + 1 : 0,
    cuts,
    idle,
    samples: (prior?.samples ?? 0) + 1,
    exposed: s.debt.filter((d, i) => d > s.firms[i].cash).length,
    atLimit: s.debt.filter((d) => d >= loanLimit).length,
    extra,
    maintenance: jobs,
    consigned,
  };
}
