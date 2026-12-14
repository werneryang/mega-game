const $ = (s) => document.querySelector(s);
const icons = {
  play: "M6 4L19 12L6 20Z",
  pause: "M8 5v14M16 5v14",
  next: "M5 5l11 7-11 7zM19 5v14",
  box: "M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5",
  save: "M4 3h12l5 5v13H3V3zM8 3v6h8V3M7 21v-8h10v8",
  flask: "M8 3h8M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10",
  center:
    "M12 1v4m0 14v4M1 12h4m14 0h4M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 11v2",
  users:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4q6 3 0 7M17 14q5 1 5 7",
  city: "M3 21V4h11v17M1 21h22M14 10h7v11M7 8h3m-3 4h3m-3 4h3",
  stock: "M3 4v16h18M6 15l5-6 4 3 6-8M16 4h5v5",
  coins: "M21 6c0 5-18 5-18 0s18-5 18 0v12c0 5-18 5-18 0V6M3 12c0 5 18 5 18 0",
  cart: "M2 4h3l3 12h11l3-9H6M9 20h1m8 0h1",
  down: "M6 9l6 6 6-6",
  more: "M9 5l7 7-7 7",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  news: "M4 3h15v17H4zM8 8h7M8 12h7M8 16h3",
};
const ico = (id, size = 18) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="' +
  (id === "play" ? "currentColor" : "none") +
  '" stroke="currentColor" stroke-width="' +
  (id === "pause" ? 4 : 1.8) +
  '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  icons[id] +
  '"/></svg>';
const firms = [
    "青禾农场",
    "远桥运输",
    "晨谷食品",
    "街角商店",
    "南岸工坊",
    "河湾银行",
  ],
  codes = ["MILL", "LINK"],
  styles = ["基本面", "趋势", "消息", "逆向"],
  homes = ["北岭", "青石镇", "云港", "南岸", "新桥", "河湾", "东林"];
const money = (n) =>
    (n / 100).toLocaleString("zh-CN", { maximumFractionDigits: 2 }),
  px = (n) => (n / 100).toFixed(2),
  num = (n) => n.toLocaleString("zh-CN");
const dialog = $("#dialog"),
  panel = $("#panel");
let data,
  s,
  t,
  last,
  busy = false,
  speed = 1,
  tab = 0,
  detail = "",
  id = 0,
  stock = 0,
  query = "",
  timer,
  duration = 30;
const btn = (act, text, idx = "", cls = "") =>
  '<button class="' +
  cls +
  '" data-act="' +
  act +
  '" data-i="' +
  idx +
  '">' +
  text +
  "</button>";
const row = (a, b) =>
  '<div class="row"><span>' + a + "</span><strong>" + b + "</strong></div>";
const group = (name, content, link = "") =>
  '<section class="group"><div class="space"><h3>' +
  name +
  "</h3>" +
  link +
  "</div>" +
  content +
  "</section>";
const title = (a, b = "") =>
  '<div class="space"><h2>' + a + "</h2>" + b + "</div>";
const chip = (a) => '<span class="chip">' + a + "</span>";
const avatar = (i) =>
  '<span class="avatar" style="background:' +
  ["#e2efd3", "#ffe6cd", "#dcecef", "#efe3fa"][i % 4] +
  '">' +
  s.people[i].name[0] +
  "</span>";
const back = (text = "返回") => btn("back", "← " + text, "", "back");
function toast(x) {
  clearTimeout(timer);
  $("#toast").textContent = x;
  $("#toast").style.display = "block";
  timer = setTimeout(() => ($("#toast").style.display = "none"), 2700);
}
function show(name, body) {
  dialog.innerHTML = title(name, btn("close", "✕")) + body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function chart(series, small = false, other = null, start = 1, unit = 100) {
  const lo = Math.min(...series, ...(other || [])),
    hi = Math.max(...series, ...(other || []));
  const w = small ? 99 : 263,
    h = small ? 32 : 108,
    y = (v) => 4 + h * (1 - (v - lo) / Math.max(1, hi - lo)),
    x = (i) => 2 + (i * w) / Math.max(1, series.length - 1);
  const path = (a) =>
    a
      .map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1))
      .join(" ");
  const c = other || series.at(-1) >= series[0] ? "#168965" : "#cf604b";
  let grid = small
    ? ""
    : Array.from(
        { length: 3 },
        (_, i) =>
          '<path stroke="#dce5dc" stroke-dasharray="3 3" d="M2 ' +
          (4 + (i * h) / 2) +
          'h263"/><text text-anchor="end" x="314" y="' +
          (10 + (i * h) / 2) +
          '">' +
          ((hi - ((hi - lo) * i) / 2) / unit).toFixed(unit === 100 ? 2 : 0) +
          "</text>",
      ).join("") +
      [0, Math.floor(series.length / 2), series.length - 1]
        .map(
          (i) =>
            '<text x="' +
            Math.max(2, x(i) - 14) +
            '" y="133">D' +
            (start + i) +
            "</text>",
        )
        .join("");
  return (
    '<svg class="' +
    (small ? "spark" : "") +
    '" viewBox="0 0 ' +
    (small ? "104 42" : "318 139") +
    '">' +
    grid +
    (!other
      ? '<path d="' +
        path(series) +
        "L" +
        x(series.length - 1) +
        " " +
        (h + 6) +
        'H2Z" fill="' +
        c +
        '" opacity=".08"/>'
      : "") +
    '<path fill="none" stroke-linejoin="round" stroke="' +
    c +
    '" stroke-width="2.3" d="' +
    path(series) +
    '"/>' +
    (other
      ? '<path fill="none" stroke="#d6803c" stroke-width="2.4" d="' +
        path(other) +
        '"/>'
      : "") +
    '<circle cx="' +
    x(series.length - 1) +
    '" cy="' +
    y(series.at(-1)) +
    '" r="3" fill="' +
    c +
    '"/></svg>'
  );
}
function overview() {
  const quotes = codes
    .map((code, j) => {
      let v = last.price[j],
        change = (v / t.at(-2).price[j] - 1) * 100;
      return btn(
        "quote",
        "<div><b>" +
          firms[2 - j] +
          "</b><small>" +
          code +
          "</small></div>" +
          chart(
            t.slice(-14).map((r) => r.price[j]),
            true,
          ) +
          '<div class="right"><strong>' +
          px(v) +
          '</strong><em class="' +
          (change >= 0 ? "up" : "down") +
          '">' +
          (change >= 0 ? "+" : "") +
          change.toFixed(2) +
          "%</em></div>",
        j,
        "quote " + (stock == j ? "on" : ""),
      );
    })
    .join("");
  const points = t.slice(-30);
  return (
    title("证券市场", chip("收盘 · 第 " + s.day + " 天")) +
    quotes +
    '<div class="chart"><div class="space caption">' +
    firms[2 - stock] +
    " · 近 30 日<span>成交 " +
    last.volume[stock] +
    " 股</span></div>" +
    chart(
      points.map((r) => r.price[stock]),
      false,
      null,
      points[0].day,
    ) +
    "</div>" +
    '<div class="space">' +
    btn("firm", "查看企业 " + ico("more", 13), 2 - stock, "link") +
    btn("trades", "当日成交 " + ico("more", 13), "", "link") +
    "</div>" +
    group(
      "河湾晨报",
      stories(5),
      btn("tab", "全部 " + ico("more", 13), 3, "link"),
    )
  );
}
function stories(n) {
  return s.news
    .slice(0, n)
    .map(
      (v) =>
        '<div class="story"><div class="space"><b>' +
        v.title +
        "</b><small>第 " +
        v.day +
        " 天</small></div><p>" +
        v.text +
        "</p></div>",
    )
    .join("");
}
function listPeople() {
  return (
    s.people
      .map((p, i) => [i, p])
      .filter(([i, p]) =>
        (p.name + firms[p.job] + styles[p.style] + homes[p.home]).includes(
          query,
        ),
      )
      .map(([i, p]) =>
        btn(
          "person",
          '<span class="person">' +
            avatar(i) +
            "<div><b>" +
            p.name +
            "</b><small>" +
            firms[p.job] +
            " · " +
            styles[p.style] +
            "</small></div></span>" +
            ico("more", 15),
          i,
          "row",
        ),
      )
      .join("") || "<p>没有匹配的居民</p>"
  );
}
function pane() {
  if (detail === "firm") {
    const f = s.firms[id],
      j = 2 - id;
    if (id === 5)
      return (
        back() +
        title("河湾银行") +
        row("现金", money(s.cash[105])) +
        row("未偿贷款", money(s.debt.reduce((a, b) => a + b))) +
        row("累计利息", money(s.interest.reduce((a, b) => a + b))) +
        group(
          "企业贷款",
          s.firms.map((v) => row(v.name, money(v.debt))).join(""),
        ) +
        "<p>按日计息，每 30 天尝试归还本金。利息和贷款均由统一现金账本登记。</p>"
      );
    return (
      back() +
      title(f.name, chip(codes[j] || "非上市")) +
      (id == 2
        ? '<div class="notice">今日交付 ' +
          last.received +
          " 吨 · 库存可加工 " +
          s.grain +
          " 份<br>今日供餐 " +
          last.meals +
          " 份</div>"
        : id == 1
          ? '<div class="notice">粮运线 · ' +
            (last.halted ? "停运" : "在运") +
            "<br>3 辆货车 · 装载 " +
            (s.route[5] + s.route[7] + s.route[9]) +
            " 吨</div>"
          : "") +
      row("现金", money(f.cash)) +
      row("贷款余额", money(f.debt)) +
      row("当日营收", money(f.rev)) +
      row("当日工资", money(f.payroll)) +
      row("出勤比例", f.work + "%") +
      row("当日利润", money(f.profit)) +
      group(
        "近 30 日利润",
        '<div class="chart">' +
          chart(
            t.slice(-30).map((x) => x.profits[id]),
            false,
            null,
            s.day - 29,
          ) +
          "</div>",
      ) +
      (codes[j]
        ? row("股价 · " + codes[j], px(s.prices[j])) +
          row("市值 · 2,000 股", money(s.prices[j] * 2000))
        : "") +
      group(
        "员工 · 20 人",
        s.people
          .map((p, i) =>
            p.job === id
              ? btn("person", p.name + "  " + ico("more", 14), i, "row")
              : "",
          )
          .join(""),
      )
    );
  }
  if (detail === "person") {
    const p = s.people[id];
    return (
      back() +
      title(p.name, avatar(id)) +
      row("社区", homes[p.home]) +
      row("工作", firms[p.job]) +
      row("今日工资", money(p.income)) +
      row("今日消费", money(p.spend)) +
      row("可用现金", money(s.cash[id])) +
      row(
        "总资产",
        money(
          s.cash[id] + p.shares.reduce((a, v, j) => a + v * s.prices[j], 0),
        ),
      ) +
      group(
        "投资 · " + styles[p.style] + "策略",
        codes
          .map(
            (c, j) =>
              row(c, p.shares[j] + " 股") +
              "<p>今日决策　" +
              p.reason[j] +
              "</p>",
          )
          .join(""),
      ) +
      group(
        "消息与关系",
        '<div class="notice">' +
          (p.news ? "最近获悉 · " + p.news : "暂未收到线路或供给预警") +
          "</div>" +
          btn(
            "person",
            "信息联系人　" + s.people[p.friend].name + ico("more", 15),
            p.friend,
            "row",
          ),
      ) +
      group(
        "个人流水",
        s.journal
          .filter((x) => x[0] === id || x[1] === id)
          .map((x) => row(x[3], (x[1] === id ? "+" : "−") + money(x[2])))
          .join(""),
      )
    );
  }
  if (detail === "trades")
    return (
      back() +
      title("今日成交", chip("ABIDES-NG")) +
      "<p>每行按买方、卖方、数量和成交价排列。</p>" +
      s.trades
        .map(([j, b, a, q, v]) =>
          row(
            codes[j] + " · " + s.people[b].name + " / " + s.people[a].name,
            q + " × " + px(v),
          ),
        )
        .join("")
    );
  if (detail === "accounts")
    return (
      back() +
      title("城市账本") +
      row("日工资总额", money(last.wages)) +
      row("日消费总额", money(last.spend)) +
      row("实际供餐", last.sold + " 份") +
      row("食品库存", last.grain + " 份") +
      row("全社会现金", money(s.supply)) +
      group(
        "居民消费 · 近 30 日",
        '<div class="chart">' +
          chart(
            t.slice(-30).map((x) => x.spend),
            false,
            null,
            s.day - 29,
          ) +
          "</div>",
      ) +
      group(
        "7 个社区",
        homes
          .map((h, i) =>
            row(h, s.people.filter((p) => p.home === i).length + " 人"),
          )
          .join(""),
      ) +
      "<p>100 名居民是独立模拟样本。市内金额均以虚拟币计价。</p>"
    );
  if (tab === 0) return overview();
  if (tab === 1)
    return (
      title("企业名录", chip("5 家企业")) +
      s.firms
        .map((f, i) =>
          btn(
            "firm",
            "<div><strong>" +
              f.name +
              "</strong><small>" +
              (codes[2 - i] || "非上市") +
              ' · 20 人</small></div><div class="right">' +
              money(f.profit) +
              "<small>当日利润</small></div>",
            i,
            "row",
          ),
        )
        .join("") +
      btn("firm", "河湾银行 " + ico("more", 16), 5, "row") +
      group(
        "供应链",
        '<div class="notice">青禾农场 → 远桥运输 → 晨谷食品 → 街角商店 → 居民</div><p>1 吨粮食可加工 50 份食品。南岸工坊向居民提供生活服务。</p>',
      )
    );
  if (tab === 2)
    return (
      title("居民档案", chip("100 人")) +
      '<input id="search" placeholder="搜索姓名、企业、策略或社区" aria-label="查找居民"><div id="people">' +
      listPeople() +
      "</div>"
    );
  return title("河湾晨报", chip("最新消息")) + stories(40);
}
function render(reset = false) {
  s = data.world;
  t = s.tape;
  last = t.at(-1);
  $("#day").innerHTML = "第 <b>" + s.day + "</b> 天";
  $("#world").innerHTML = ico("box", 16) + data.name + ico("down", 14);
  $("#play").innerHTML = ico(data.speed ? "pause" : "play", 17);
  $("#play").setAttribute("aria-label", data.speed ? "暂停" : "开始运行");
  $("#speed").textContent = speed + "×";
  $("#status").innerHTML =
    '<i class="dot" style="background:' +
    (last.halted ? "#d05c34" : "#35a471") +
    '"></i>' +
    (last.halted ? "第 " + s.stops.at(-1)[1] + " 天复运" : "运输正常") +
    " · " +
    (data.speed ? "运行中" : "已暂停");
  city.update(
    s.route,
    last.halted,
    !!data.speed,
    detail === "firm" ? id : -1,
    detail === "person" ? id : -1,
  );
  $("#metrics").innerHTML = [
    ["users", "独立居民", "100", "tab", 2, "#e2f2da", "#388160"],
    ["city", "食品库存", num(s.grain) + " 份", "firm", 2, "#f9eaca", "#a77426"],
    [
      "coins",
      "今日工资",
      money(last.wages),
      "accounts",
      0,
      "#e2ecfa",
      "#3e739b",
    ],
    [
      "cart",
      "今日消费",
      money(last.spend),
      "accounts",
      0,
      "#f6e4db",
      "#aa6347",
    ],
  ]
    .map(([ic, n, v, a, i, b, c]) =>
      btn(
        a,
        '<div class="micon" style="background:' +
          b +
          ";color:" +
          c +
          '">' +
          ico(ic, 22) +
          '</div><div class="stat">' +
          n +
          "<b>" +
          v +
          "</b></div>",
        i,
      ),
    )
    .join("");
  $("#tabs").innerHTML = ["总览", "企业", "居民", "新闻"]
    .map((x, i) => btn("tab", x, i, tab === i ? "on" : ""))
    .join("");
  if (document.activeElement?.id !== "search" || reset) {
    let pos = panel.scrollTop;
    panel.innerHTML = pane();
    panel.scrollTop = reset ? 0 : pos;
    if ($("#search")) $("#search").value = query;
  }
  if (data.error) toast(data.error);
}
async function act(op, opts = {}) {
  if (busy) return;
  busy = true;
  try {
    const res = await fetch(
      op ? "/api/action" : "/api/state",
      op
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ op, ...opts }),
          }
        : {},
    );
    let value = await res.json();
    if (!res.ok) throw new Error(value.error || "请求失败");
    data = value;
    render();
    return value;
  } catch (e) {
    if (dialog.open) dialog.close();
    toast("操作未完成 · " + e.message);
    return null;
  } finally {
    busy = false;
  }
}
function experiments() {
  show(
    "平行世界实验",
    '<div class="notice">从第 ' +
      s.day +
      ' 天收盘状态复制两个世界。原世界保持暂停，两个分支都可以存取。</div><h3>如果粮运线中断？</h3><p>对照组保持现状。实验组停驶全部 3 辆货车。观察库存、工资、居民消费与股价的变化。</p><div class="options">' +
      [7, 15, 30, 60]
        .map((n) => btn("length", n + " 天", n, n === duration ? "on" : ""))
        .join("") +
      "</div><p>两组使用相同的初始资产、随机种子和行为规则。首次生成新线路轨迹需要几秒钟。</p>" +
      btn("run", "运行对照实验", "", "solid") +
      btn("intervene", "仅启动停运分支", "", "experimentAlt"),
  );
}
function compare(x) {
  let [a, b] = x.arms;
  let cells = [
    ["到货量（吨）", (d) => d.accepted, num],
    ["食品销量（份）", (d) => d.sold, num],
    ["工资总额", (d) => d.wages, money],
    ["居民消费", (d) => d.spend, money],
    ["食品厂利润", (d) => d.profits[2], money],
    ["食品厂收盘价", (d) => d.price[0], px],
    ["运输公司收盘价", (d) => d.price[1], px],
  ];
  show(
    "第 " + (x.start + 1) + "–" + (x.start + x.n) + " 天 · 实验结果",
    '<p>食品库存变化（份）</p><div class="legend"><i></i>正常运输<i></i>车队停运</div><div class="chart">' +
      chart(
        a.series.map((r) => r.grain),
        false,
        b.series.map((r) => r.grain),
        x.start + 1,
        1,
      ) +
      "</div><table><tr><th>指标</th><th>对照</th><th>停运</th><th>差额</th></tr>" +
      cells
        .map(([k, get, fmt]) => {
          let u = get(a.totals),
            v = get(b.totals);
          return (
            "<tr><td>" +
            k +
            "</td><td>" +
            fmt(u) +
            "</td><td>" +
            fmt(v) +
            '</td><td class="' +
            (v < u ? "down" : "up") +
            '">' +
            fmt(v - u) +
            "</td></tr>"
          );
        })
        .join("") +
      '</table><p>首日可能包含上一运输周期已交付的粮食。两个世界均已存档，可继续观察恢复过程。</p><div class="space">' +
      btn("load", "进入对照组", a.id, "solid") +
      btn("load", "进入停运组", b.id, "solid") +
      "</div>",
  );
}
document.oninput = (e) => {
  if (e.target.id === "search") {
    query = e.target.value;
    $("#people").innerHTML = listPeople();
  }
};
let previous = [];
window.addEventListener("resident", (e) => {
  previous.push([tab, detail, id]);
  tab = 2;
  detail = "person";
  id = e.detail;
  render(true);
  if (innerWidth <= 730) $("aside").scrollIntoView({ behavior: "smooth" });
});
document.onclick = async (e) => {
  let b = e.target.closest("[data-act]");
  if (!b) return;
  let a = b.dataset.act,
    i = Number(b.dataset.i || 0);
  if (a === "close") {
    dialog.close();
    return;
  }
  if (!s) return;
  if (["in", "out", "center"].includes(a)) {
    city.adjust(a === "center" ? 0 : a === "in" ? 0.2 : -0.2);
    return;
  }
  if (
    ["firm", "person", "accounts", "trades", "tab", "back", "quote"].includes(a)
  ) {
    if (a === "tab") {
      detail = "";
      tab = i;
      query = "";
      previous = [];
    } else if (a === "back") {
      [tab, detail, id] = previous.pop() || [0, "", 0];
    } else if (a === "quote") {
      stock = i;
    } else {
      previous.push([tab, detail, id]);
      detail = a;
      id = i;
      tab = a === "person" ? 2 : a === "firm" ? 1 : 0;
    }
    render(true);
    if (innerWidth <= 730 && b.closest("#map"))
      $("aside").scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (busy) return;
  if (a === "play") await act("play", { rate: data.speed ? 0 : speed });
  if (a === "speed") {
    speed = speed === 1 ? 3 : speed === 3 ? 7 : 1;
    if (data.speed) await act("play", { rate: speed });
    else render();
  }
  if (a === "next") await act("step", { days: 1 });
  if (a === "jump") {
    await act("pause");
    show(
      "推进模拟时间",
      '<p>每天都会结算生产、消费、工资和证券交易。运行结束后暂停。</p><div class="options">' +
        [7, 30, 365].map((n) => btn("days", "+" + n + " 天", n)).join("") +
        "</div>",
    );
  }
  if (a === "days") {
    show(
      "正在运行",
      '<div class="wait">推进 ' + i + " 天，核对每日账目…</div>",
    );
    if (await act("step", { days: i })) dialog.close();
  }
  if (a === "save" && (await act("save")))
    toast("已保存第 " + s.day + " 天 · 左上角可读取");
  if (a === "saves") {
    if (await act("pause"))
      show(
        "世界存档",
        "<p>读取时自动保留切换前的世界。存档位于本机。</p>" +
          data.saves
            .map((v) =>
              btn(
                "load",
                "<span>" +
                  v.name +
                  " · 第 " +
                  v.day +
                  " 天</span>" +
                  ico("more", 16),
                v.id,
                "row",
              ),
            )
            .join("") +
          '<p><a href="/api/export" download="world.json">导出当前世界 JSON</a></p>',
      );
  }
  if (a === "load") {
    if (await act("load", { id: i })) {
      dialog.close();
      detail = "";
      tab = 0;
      previous = [];
      render(true);
      toast("已进入 " + data.name);
    }
  }
  if (a === "experiment" && (await act("pause"))) {
    if (s.stops.some(([a, b]) => b > s.day + 1))
      show(
        "本轮停运尚未结束",
        "<p>车队将在第 " +
          s.stops.at(-1)[1] +
          " 天复运。请继续推进时间，或从存档中切换世界。</p>",
      );
    else experiments();
  }
  if (a === "length") {
    duration = i;
    experiments();
  }
  if (a === "intervene") {
    show("正在建立分支", '<div class="wait">保存起点，停驶 3 辆货车…</div>');
    if (await act("intervene", { duration })) {
      dialog.close();
      tab = 0;
      detail = "";
      render(true);
      toast("已进入停运首日 · 点击播放观察后续变化");
    }
  }
  if (a === "run") {
    show(
      "实验进行中",
      '<div class="wait">生成 OpenTTD 货运轨迹，结算两个世界…</div>',
    );
    let result = await act("experiment", { duration });
    if (result) compare(result.experiment);
  }
};
document.onkeydown = (e) => {
  if (
    e.code === "Space" &&
    !dialog.open &&
    !["INPUT", "BUTTON"].includes(e.target.tagName)
  ) {
    e.preventDefault();
    $("#play").click();
  }
};
$("#next").innerHTML = ico("next");
$("#save").innerHTML = ico("save") + "存档";
$("#center").innerHTML = ico("center");
$("#experiment").innerHTML = ico("flask") + "平行实验";
act().then(() => {
  if (data?.speed) speed = data.speed;
});
setInterval(() => {
  if (!busy && data?.speed && !dialog.open) act();
}, 350);
