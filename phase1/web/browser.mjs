import { initialize } from "./society.mjs";
import { join, plan } from "./resident.mjs?v=mind1";
import { advance, arm, trading } from "./engine.mjs?v=mind1";

// The live world (key 0) and newly created saves commit atomically. An old tab
// cannot replace a newer revision written by another tab in this browser.
const conflict = "行情或世界已更新，请刷新后核对";
const request = (r) =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
async function storage() {
  try {
    const open = indexedDB.open("market-universe:riverbend:web-v1", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("worlds");
    const db = await request(open);
    return {
      durable: true,
      get: (key) =>
        request(db.transaction("worlds").objectStore("worlds").get(key)),
      write: (rev, rows) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction("worlds", "readwrite"),
            store = tx.objectStore("worlds");
          tx.oncomplete = resolve;
          tx.onabort = () => reject(tx.error || Error(conflict));
          const check = store.get("rev");
          check.onsuccess = () => {
            if ((check.result ?? 0) !== rev) {
              tx.abort();
              return;
            }
            for (const [k, v] of rows) store.put(v, k);
            store.put(rev + 1, "rev");
          };
        }),
    };
  } catch {
    const cache = new Map();
    return {
      durable: false,
      get: (key) => structuredClone(cache.get(key)),
      write: (_, rows) => {
        for (const [k, v] of rows) cache.set(k, structuredClone(v));
      },
    };
  }
}

export async function start() {
  const res = await fetch("./routes.json");
  if (!res.ok) throw Error("无法加载城市数据，请刷新重试");
  const { seed, routes } = await res.json(),
    db = await storage();
  const fresh = () => initialize(advance(structuredClone(seed), 30, routes));
  let current = await db.get(0),
    speed = 0,
    last = 0;
  if (!current) {
    const world = fresh();
    const first = { name: "初始世界", day: 30, id: 1 };
    current = { world, name: "主世界", revision: 1, saves: [first] };
    try {
      await db.write(0, [
        [0, current],
        [1, world],
      ]);
    } catch (e) {
      current = await db.get(0);
      if (!current) throw e;
    }
  }
  initialize(current.world);
  const view = () => ({
    ...current,
    speed,
    durable: db.durable,
    world: { ...current.world, tape: current.world.tape.slice(-90) },
  });
  async function dispatch(m) {
    if (!m.op) {
      if (!speed || document.hidden) {
        last = performance.now();
        return view();
      }
      const n = Math.min(
        7,
        Math.floor(((performance.now() - last) * speed) / 1000),
      );
      if (!n) return view();
      last += (n * 1000) / speed;
      m = { op: "tick", days: n };
    }
    const { op } = m;
    if (op !== "tick") speed = 0;
    if (op === "pause") return view();
    const old = current.world;
    if (op === "play") {
      if (old.live) throw Error("请先在交易所完成收盘");
      if (![0, 1, 3, 7].includes(m.rate)) throw Error("无效速度");
      speed = m.rate;
      last = performance.now();
      return view();
    }
    const next = {
      ...current,
      revision: current.revision + 1,
      saves: current.saves.slice(),
    };
    const writes = [];
    function save(name, w) {
      const id = (next.saves[0]?.id || 0) + 1;
      let day = w.day;
      if (w.live) {
        day++;
        const min = w.live.minute;
        name +=
          " · 盘中 " +
          Math.floor(min / 60) +
          ":" +
          String(min % 60).padStart(2, "0");
      }
      next.saves.unshift({ name, day, id });
      writes.push([id, w]);
      return id;
    }
    let experiment;
    if (["open", "order", "cancel", "hour", "close", "release"].includes(op)) {
      if (m.revision !== current.revision) throw Error(conflict);
      next.world = trading(structuredClone(old), m, routes);
    } else if (old.live && !["save", "load"].includes(op))
      throw Error("请先在交易所完成收盘");
    else if (op === "join" || op === "plan") {
      if (m.revision !== current.revision) throw Error(conflict);
      next.world = structuredClone(old);
      if (op === "join") {
        join(next.world, m);
        save("入住前", old);
      } else plan(next.world, m);
    } else if (op === "tick" || op === "step") {
      if (op === "step" && ![1, 7, 30, 365].includes(m.days))
        throw Error("无效时长");
      next.world = advance(structuredClone(old), m.days, routes);
    } else if (op === "save") save("手动 · " + current.name, old);
    else if (op === "fresh" || op === "load") {
      if (op === "fresh") {
        next.name = "新世界";
        next.world = fresh();
      } else {
        const found = current.saves.find((v) => v.id === m.id);
        if (!found) throw Error("存档不存在");
        next.world = await db.get(m.id);
        if (!next.world || next.world.engine !== seed.engine)
          throw Error("存档版本或校验值不匹配");
        next.name = found.name
          .split(" · 盘中 ")[0]
          .replace(/^(手动|切换前) · /, "");
      }
      save("切换前 · " + current.name, old);
    } else if (op === "experiment" || op === "intervene") {
      const n = m.duration,
        start = old.day;
      if (![7, 15, 30, 60].includes(n)) throw Error("无效实验");
      if (old.stops.some(([, b]) => b > start + 1))
        throw Error("请先推进至线路恢复");
      const shock = structuredClone(old);
      shock.stops.push([start + 1, start + n + 1]);
      if (op === "intervene") {
        next.name = "停运 #" + save("停运前", old);
        next.world = advance(shock, 1, routes);
      } else {
        const control = advance(structuredClone(old), n, routes);
        advance(shock, n, routes);
        const base = save("实验起点", old);
        experiment = {
          start,
          n,
          base,
          arms: [
            arm(save("对照 #" + base, control), control, start),
            arm(save("停运 #" + base, shock), shock, start),
          ],
        };
      }
    } else throw Error("未知操作");
    initialize(next.world);
    await db.write(current.revision, [[0, next], ...writes]);
    current = next;
    return { ...view(), experiment };
  }
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
  });
  return {
    async action(m) {
      try {
        return await dispatch(m);
      } catch (e) {
        speed = 0;
        if (e.message === conflict) current = await db.get(0);
        initialize(current.world);
        throw e;
      }
    },
    download() {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(current.world)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.download = "riverbend-day-" + current.world.day + ".json";
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    },
  };
}
