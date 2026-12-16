export const traits = {
  age: [18, 85],
  drive: [0, 2],
  social: [0, 2],
  thrift: [0, 2],
  goal: [0, 3],
  talent: [0, 2],
};
const { min, max, floor } = Math;
export function initialize(s) {
  if (s.live || s.people[0].mind) return s;
  s.people.forEach((p, i) => {
    let x = (i + 1) * 7919 + s.seed;
    function draw(n) {
      x = (x * 48271) % 2147483647;
      return x % n;
    }
    p.mind = {
      age: 18 + draw(63),
      drive: draw(3),
      social: draw(3),
      thrift: draw(3),
      goal: draw(4),
      talent: draw(3),
      energy: 50 + draw(51),
      mood: 55 + draw(31),
      lonely: draw(45),
      skill: draw(31),
      stress: 0,
      trust: 0,
      visits: 0,
      days: 0,
      memory: [],
    };
  });
  return s;
}
export function decide(s) {
  if (!s.people[0].mind) return null;
  return s.people.map((p, i) => {
    const m = p.mind,
      age = m.age + floor(m.days / 365);
    const low = s.cash[i] < 60000 + 30000 * m.thrift + 30000 * (m.goal === 0);
    const focus =
      m.energy < 15 ? 4 : low || m.stress >= 6 ? 0 : m.lonely > 75 ? 2 : m.goal;
    const work =
      m.energy >
      max(
        3,
        22 -
          6 * m.drive +
          10 * [3, 4].includes(focus) -
          10 * [0, 1].includes(focus),
      );
    let visit = -1;
    if (m.lonely >= 55 - 10 * m.social - 15 * (focus === 2)) {
      visit = p.friend;
      if ((m.visits + i) % max(2, 6 - m.social - Number(focus === 2)) === 0)
        visit = (i + 1 + ((s.day * 17 + i * 13) % 99)) % 100;
    }
    const manual = s.role?.id === i && s.role.plan;
    m.activity = max(
      10,
      min(
        110,
        p.risk + floor((m.mood - 65) / 3) - 3 * m.stress - 8 * m.thrift + 8,
      ),
    );
    return {
      ...(manual || { work, food: true, service: false, visit }),
      focus: manual ? 5 : focus,
      manual: !!manual,
      age,
    };
  });
}
export function wants(m, c, draw, cash, active) {
  const score =
    46 -
    17 * m.thrift +
    max(0, 75 - m.mood) +
    23 * (c.focus === 3) -
    24 * (c.focus === 0) -
    2 * m.stress;
  const adjustment = active ? 20 + floor((cash - 200000) / 3500) : 0;
  return cash > 50000 + 20000 * m.thrift && draw * 100 < score + adjustment;
}
export function socialize(s, choices) {
  const informed = s.people.map((p) => p.aware === s.signalDay);
  choices.forEach((c, i) => {
    const j = c.visit;
    if (j < 0) return;
    const a = s.people[i],
      b = s.people[j],
      m = a.mind;
    m.trust = a.friend === j ? min(100, m.trust + 15) : 10;
    a.friend = j;
    m.visits++;
    choices[j].guest = true;
    if (s.signalDay && (informed[i] || informed[j]))
      for (const p of [a, b])
        Object.assign(p, { aware: s.signalDay, news: s.bulletin });
  });
}
export function learn(s, choices) {
  const bound = (v) => max(0, min(100, v));
  choices.forEach((c, i) => {
    const p = s.people[i],
      m = p.mind,
      ate = p.spend >= 2500,
      fun = p.spend % 2500 === 950,
      met = c.visit >= 0 || !!c.guest;
    m.days++;
    if (c.work) {
      m.energy -= 7 + floor(c.age / 25) - floor(m.skill / 35);
      if (m.days % (10 - m.talent * 2 - 3 * (c.focus === 1)) === 0)
        m.skill = min(100, m.skill + 1);
    } else m.energy += 42;
    m.energy = bound(m.energy + (ate ? 3 : -7) + (fun ? 2 : 0));
    m.lonely = bound(
      m.lonely + 5 + 2 * m.social - (met ? 32 + floor(m.trust / 10) : 0),
    );
    m.stress = min(10, max(0, m.stress + (p.income < p.spend ? 2 : -1)));
    const target =
      50 +
      floor(m.energy / 4) +
      14 * fun +
      12 * met -
      15 * !ate -
      floor(m.lonely / 4) -
      2 * m.stress;
    m.mood = bound(floor((3 * m.mood + target + 2) / 4));
    m.memory.unshift([
      s.day,
      c.focus,
      +c.work,
      +ate,
      +fun,
      c.visit,
      p.income - p.spend,
    ]);
    m.memory.length = min(7, m.memory.length);
  });
  s.tape.at(-1).society = {
    working: choices.filter((c) => c.work).length,
    visits: choices.filter((c) => c.visit >= 0).length,
    mood: floor(s.people.reduce((n, p) => n + p.mind.mood, 0) / 100),
  };
}
