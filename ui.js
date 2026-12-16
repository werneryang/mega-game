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
let firms, styles, homes;
const codes = ["MILL", "LINK"];
const money = (n) =>
    (n / 100).toLocaleString(document.documentElement.lang, {
      maximumFractionDigits: 2,
    }),
  px = (n) => (n / 100).toFixed(2),
  num = (n) => n.toLocaleString(document.documentElement.lang);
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
  s.role?.id === i
    ? portrait(s.role)
    : '<span class="avatar" style="background:' +
      ["#e2efd3", "#ffe6cd", "#dcecef", "#efe3fa"][i % 4] +
      '">' +
      s.people[i].name[0] +
      "</span>";
const back = (text = L("返回", "Back")) => btn("back", "← " + text, "", "back");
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
    title(
      L("证券市场", "Markets"),
      chip(L("收盘 · 第 " + s.day + " 天", "Close · Day " + s.day)),
    ) +
    quotes +
    '<div class="chart"><div class="space caption">' +
    firms[2 - stock] +
    L(" · 近 30 日<span>成交 ", " · 30 days<span>Vol. ") +
    last.volume[stock] +
    L(" 股</span></div>", " sh</span></div>") +
    chart(
      points.map((r) => r.price[stock]),
      false,
      null,
      points[0].day,
    ) +
    "</div>" +
    '<div class="space">' +
    btn(
      "firm",
      L("查看企业 ", "Company ") + ico("more", 13),
      2 - stock,
      "link",
    ) +
    btn("trades", L("当日成交 ", "Trades ") + ico("more", 13), "", "link") +
    "</div>" +
    btn(
      "venue",
      ico("stock") +
        (s.live
          ? L("返回盘中交易", "Resume trading")
          : L("进入交易所", "Open exchange")) +
        ico("more", 15),
      "",
      "enterMarket",
    ) +
    group(
      L("河湾晨报", "Riverbend Daily"),
      stories(5),
      btn("tab", L("全部 ", "All ") + ico("more", 13), 3, "link"),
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
        L("</b><small>第 ", "</b><small>Day ") +
        v.day +
        L(" 天</small></div><p>", "</small></div><p>") +
        v.text +
        "</p></div>",
    )
    .join("");
}
function listPeople() {
  return (
    s.people
      .map((p, i) => [i, p])
      .filter(([i]) => matchesResident(data.world.people[i], i, query))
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
      .join("") || L("<p>没有匹配的居民</p>", "<p>No matching residents</p>")
  );
}
function pane() {
  if (detail === "room" && s.role) return room();
  if (detail === "study") return study();
  if (detail === "firm") {
    const f = s.firms[id],
      j = 2 - id;
    if (id === 5)
      return (
        back() +
        title(L("河湾银行", "Riverbend Bank")) +
        row(L("现金", "Cash"), money(s.cash[105])) +
        row(
          L("未偿贷款", "Outstanding loans"),
          money(s.debt.reduce((a, b) => a + b)),
        ) +
        row(
          L("累计利息", "Interest earned"),
          money(s.interest.reduce((a, b) => a + b)),
        ) +
        group(
          L("企业贷款", "Business loans"),
          s.firms.map((v) => row(v.name, money(v.debt))).join(""),
        ) +
        L(
          "<p>按日计息，每 30 天尝试归还本金。利息和贷款均由统一现金账本登记。</p>",
          "<p>Interest accrues daily. Firms try to repay principal every 30 days. The city ledger records all loans and interest.</p>",
        )
      );
    return (
      back() +
      title(f.name, chip(codes[j] || L("非上市", "Private"))) +
      (id == 2
        ? L(
            '<div class="notice">今日交付 ',
            '<div class="notice">Delivered today · ',
          ) +
          last.received +
          L(" 吨 · 库存可加工 ", " t<br>Stock covers ") +
          s.grain +
          L(" 份<br>今日供餐 ", " meals<br>Meals supplied today · ") +
          last.meals +
          L(" 份</div>", "</div>")
        : id == 1
          ? L(
              '<div class="notice">粮运线 · ',
              '<div class="notice">Grain route · ',
            ) +
            (last.halted ? L("停运", "Suspended") : L("在运", "Operating")) +
            L("<br>3 辆货车 · 装载 ", "<br>3 trucks carrying ") +
            (s.route[5] + s.route[7] + s.route[9]) +
            L(" 吨</div>", " t</div>")
          : "") +
      row(L("现金", "Cash"), money(f.cash)) +
      row(L("贷款余额", "Loan balance"), money(f.debt)) +
      row(L("当日营收", "Revenue today"), money(f.rev)) +
      row(L("当日工资", "Payroll today"), money(f.payroll)) +
      row(L("排班比例", "Shift load"), f.work + "%") +
      (last.society
        ? row(
            L("今日出勤", "At work"),
            s.people.filter(
              (p) => p.job === id && (p.mind.memory[0]?.[2] ?? p.income > 0),
            ).length + " / 20",
          )
        : "") +
      row(L("当日利润", "Profit today"), money(f.profit)) +
      group(
        L("近 30 日利润", "Profit · 30 days"),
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
        ? row(L("股价 · ", "Share price · ") + codes[j], px(s.prices[j])) +
          row(
            L("市值 · 2,000 股", "Market cap · 2,000 shares"),
            money(s.prices[j] * 2000),
          ) +
          btn("venue", L("交易 ", "Trade ") + codes[j], j, "enterMarket")
        : "") +
      group(
        L("员工 · 20 人", "20 employees"),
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
      (!s.role
        ? btn(
            "life-pick",
            L("扮演这位居民", "Play as this resident"),
            id,
            "enterMarket",
          )
        : id === playerId()
          ? btn(
              "life-room",
              L("回到我的房间", "Return to my room"),
              id,
              "enterMarket",
            )
          : btn(
              "life-visit",
              L("安排拜访", "Plan a visit"),
              id,
              "enterMarket",
            )) +
      mindPanel(p) +
      row(L("社区", "District"), homes[p.home]) +
      row(L("工作", "Employer"), firms[p.job]) +
      row(L("今日工资", "Wages"), money(p.income)) +
      row(L("今日消费", "Spending"), money(p.spend)) +
      (p.idleDays == null
        ? ""
        : row(L("连续无成交天数", "Days without a fill"), p.idleDays)) +
      row(L("可用现金", "Cash"), money(s.cash[id])) +
      row(
        L("总资产", "Total assets"),
        money(
          s.cash[id] + p.shares.reduce((a, v, j) => a + v * s.prices[j], 0),
        ),
      ) +
      group(
        L("投资 · ", "Investing · ") + styles[p.style] + L("策略", ""),
        codes
          .map(
            (c, j) =>
              row(c, p.shares[j] + L(" 股", " sh")) +
              L("<p>今日决策　", "<p>Today · ") +
              p.reason[j] +
              "</p>",
          )
          .join(""),
      ) +
      group(
        L("消息与关系", "News and contacts"),
        '<div class="notice">' +
          (p.news
            ? L("最近获悉 · ", "Latest news · ") + p.news
            : L("暂未收到线路或供给预警", "No freight or supply alerts yet")) +
          "</div>" +
          btn(
            "person",
            L("信息联系人　", "Contact · ") +
              s.people[p.friend].name +
              ico("more", 15),
            p.friend,
            "row",
          ),
      ) +
      group(
        L("个人流水", "Transactions"),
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
      title(L("今日成交", "Today's trades"), chip("ABIDES-NG")) +
      L(
        "<p>每行按买方、卖方、数量和成交价排列。</p>",
        "<p>Buyer / seller · quantity \u00d7 price</p>",
      ) +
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
      title(L("城市账本", "City ledger")) +
      row(L("日工资总额", "Total wages"), money(last.wages)) +
      row(L("日消费总额", "Total spending"), money(last.spend)) +
      row(L("实际供餐", "Meals sold"), last.sold + L(" 份", " meals")) +
      row(L("食品库存", "Food stock"), last.grain + L(" 份", " meals")) +
      row(L("全社会现金", "Cash in circulation"), money(s.supply)) +
      group(L("城市健康", "City health"), healthRows(last, row)) +
      group(
        L("居民消费 · 近 30 日", "Spending · 30 days"),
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
        L("7 个社区", "7 districts"),
        homes
          .map((h, i) =>
            row(
              h,
              s.people.filter((p) => p.home === i).length +
                L(" 人", " residents"),
            ),
          )
          .join(""),
      ) +
      L(
        "<p>100 名居民是独立模拟样本。市内金额均以虚拟币计价。</p>",
        "<p>The city simulates 100 individual residents. All figures use virtual currency.</p>",
      )
    );
  if (tab === 0) return overview();
  if (tab === 1)
    return (
      title(L("企业名录", "Companies"), chip(L("5 家企业", "5 firms"))) +
      s.firms
        .map((f, i) =>
          btn(
            "firm",
            "<div><strong>" +
              f.name +
              "</strong><small>" +
              (codes[2 - i] || L("非上市", "Private")) +
              L(
                ' · 20 人</small></div><div class="right">',
                ' · 20 staff</small></div><div class="right">',
              ) +
              money(f.profit) +
              L(
                "<small>当日利润</small></div>",
                "<small>Profit today</small></div>",
              ),
            i,
            "row",
          ),
        )
        .join("") +
      btn(
        "firm",
        L("河湾银行 ", "Riverbend Bank ") + ico("more", 16),
        5,
        "row",
      ) +
      group(
        L("供应链", "Supply chain"),
        L(
          '<div class="notice">青禾农场 → 远桥运输 → 晨谷食品 → 街角商店 → 居民</div><p>1 吨粮食可加工 50 份食品。南岸工坊向居民提供生活服务。</p>',
          '<div class="notice">Greenfield Farm → Bridge Freight → Dawn Foods → Corner Shop → Residents</div><p>One tonne of grain makes 50 meals. Southbank Works provides household services.</p>',
        ),
      )
    );
  if (tab === 2)
    return (
      title(L("居民档案", "Residents"), chip(L("100 人", "100 people"))) +
      L(
        '<input id="search" placeholder="搜索姓名、企业、策略或社区" aria-label="查找居民"><div id="people">',
        '<input id="search" placeholder="Name, firm, strategy or district" aria-label="Find a resident"><div id="people">',
      ) +
      listPeople() +
      "</div>"
    );
  return (
    title(L("河湾晨报", "Riverbend Daily"), chip(L("最新消息", "Latest"))) +
    stories(40)
  );
}
function render(reset = false) {
  s = displayWorld(data.world);
  t = s.tape;
  last = t.at(-1);
  $("#day").innerHTML = L("第 <b>", "Day <b>") + s.day + L("</b> 天", "</b>");
  $(".venueBtn").textContent = s.live
    ? L("盘中交易", "Trading")
    : L("交易所", "Exchange");
  $("#world").innerHTML =
    ico("box", 16) + worldName(data.name) + ico("down", 14);
  $("#play").innerHTML = ico(data.speed ? "pause" : "play", 17);
  $("#play").setAttribute(
    "aria-label",
    data.speed ? L("暂停", "Pause") : L("开始运行", "Play"),
  );
  $("#speed").textContent = speed + "×";
  $("#status").innerHTML =
    '<i class="dot" style="background:' +
    (last.halted ? "#d05c34" : "#35a471") +
    '"></i>' +
    (last.halted
      ? L(
          "第 " + s.stops.at(-1)[1] + " 天复运",
          "Resumes D" + s.stops.at(-1)[1],
        )
      : L("运输正常", "Freight active")) +
    " · " +
    (s.live
      ? L("显示上日收盘 · 交易中", "Prior close · Trading")
      : data.speed
        ? L("运行中", "Running")
        : L("已暂停", "Paused"));
  city.update(
    s.route,
    last.halted,
    !!data.speed,
    detail === "firm" ? id : -1,
    detail === "person" ? id : detail === "room" ? playerId() : -1,
    s.role ? { id: playerId(), ...appearance(s.role) } : null,
  );
  $("#metrics").innerHTML = [
    [
      "users",
      L("独立居民", "Residents"),
      "100",
      "tab",
      2,
      "#e2f2da",
      "#388160",
    ],
    [
      "city",
      L("食品库存", "Food stock"),
      num(s.grain) + L(" 份", ""),
      "firm",
      2,
      "#f9eaca",
      "#a77426",
    ],
    [
      "coins",
      L("今日工资", "Wages"),
      money(last.wages),
      "accounts",
      0,
      "#e2ecfa",
      "#3e739b",
    ],
    [
      "cart",
      L("今日消费", "Spending"),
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
  lifeNavigation();
  if (browserMode) {
    awayLabel();
    webGame.then((game) => game.study(detail === "study"));
  }
  $("#tabs").innerHTML = [
    L("总览", "Overview"),
    L("企业", "Firms"),
    L("居民", "People"),
    L("新闻", "News"),
  ]
    .map((x, i) => btn("tab", x, i, tab === i ? "on" : ""))
    .join("");
  if (document.activeElement?.id !== "search" || reset) {
    let pos = panel.scrollTop;
    panel.innerHTML = pane();
    panel.scrollTop = reset ? 0 : pos;
    if ($("#search")) $("#search").value = query;
  }
  if (data.error) toast(displayText(data.error));
  if (data.durable === false)
    $("#status").textContent += L(" · 临时模式", " · Temporary");
}
const browserMode = !document.documentElement.hasAttribute("data-native");
const webGame = browserMode
  ? import("./browser.mjs?v=city2").then((m) => m.start())
  : null;
async function nativeAction(op, opts) {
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
  const value = await res.json();
  if (!res.ok)
    throw new Error(
      displayText(value.error) || L("请求失败", "Request failed"),
    );
  return value;
}
async function act(op, opts = {}) {
  if (busy) return;
  busy = true;
  try {
    const value = webGame
      ? await (await webGame).action({ op, ...opts })
      : await nativeAction(op, opts);
    data = value;
    render();
    return value;
  } catch (e) {
    const reason = displayText(e.message);
    if (!data) {
      show(
        L("无法启动游戏", "Could not start the game"),
        '<p id="startError"></p>' +
          btn("reload", L("重新加载", "Reload"), "", "solid"),
      );
      $("#startError").textContent = reason;
    } else {
      if (browserMode) data.speed = 0;
      if (dialog.open) dialog.close();
      if ($("#venue").open) $("#tradeNote").textContent = reason;
      else toast(L("操作未完成 · ", "Action failed · ") + reason);
    }
    return null;
  } finally {
    busy = false;
  }
}
function experiments() {
  show(
    L("平行世界实验", "Parallel worlds"),
    (browserMode
      ? "<small>" +
        L(
          "网页试玩 · 预生成货运路线，其他日期的停运按暂停车队模拟。",
          "Web playtest · Recorded freight routes, with simulated pauses for custom dates.",
        ) +
        "</small>"
      : "") +
      L(
        '<div class="notice">从第 ',
        '<div class="notice">Create two worlds from the close of day ',
      ) +
      s.day +
      L(
        ' 天收盘状态复制两个世界。原世界保持暂停，两个分支都可以存取。</div><h3>如果粮运线中断？</h3><p>对照组保持现状。实验组停驶全部 3 辆货车。观察库存、工资、居民消费与股价的变化。</p><div class="options">',
        '. Both branches are saved. Your current world stays paused.</div><h3>What if grain deliveries stop?</h3><p>Keep freight running in the control world and stop all three trucks in the other. Compare inventory, wages, spending and stock prices.</p><div class="options">',
      ) +
      [7, 15, 30, 60]
        .map((n) =>
          btn("length", n + L(" 天", " days"), n, n === duration ? "on" : ""),
        )
        .join("") +
      L(
        "</div><p>两组使用相同的初始资产、随机种子和行为规则。首次生成新线路轨迹需要几秒钟。</p>",
        "</div><p>Both worlds start with the same assets, random seed and rules. Generating a new freight schedule can take a few seconds.</p>",
      ) +
      btn("run", L("运行对照实验", "Run comparison"), "", "solid") +
      btn(
        "intervene",
        L("仅启动停运分支", "Start shutdown only"),
        "",
        "experimentAlt",
      ),
  );
}
function compare(x) {
  let [a, b] = x.arms;
  let cells = [
    [L("到货量（吨）", "Grain (t)"), (d) => d.accepted, num],
    [L("食品销量（份）", "Meals sold"), (d) => d.sold, num],
    [L("工资总额", "Wages"), (d) => d.wages, money],
    [L("居民消费", "Spending"), (d) => d.spend, money],
    [L("食品厂利润", "Mill profit"), (d) => d.profits[2], money],
    [L("食品厂收盘价", "MILL close"), (d) => d.price[0], px],
    [L("运输公司收盘价", "LINK close"), (d) => d.price[1], px],
  ];
  show(
    L("第 ", "Days ") +
      (x.start + 1) +
      "–" +
      (x.start + x.n) +
      L(" 天 · 实验结果", " · Results"),
    L(
      '<p>食品库存变化（份）</p><div class="legend"><i></i>正常运输<i></i>车队停运</div><div class="chart">',
      '<p>Food stock (meals)</p><div class="legend"><i></i>Normal freight<i></i>Shutdown</div><div class="chart">',
    ) +
      chart(
        a.series.map((r) => r.grain),
        false,
        b.series.map((r) => r.grain),
        x.start + 1,
        1,
      ) +
      L(
        "</div><table><tr><th>指标</th><th>对照</th><th>停运</th><th>差额</th></tr>",
        "</div><table><tr><th>Metric</th><th>Control</th><th>Shutdown</th><th>Change</th></tr>",
      ) +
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
      L(
        '</table><p>首日可能包含上一运输周期已交付的粮食。两个世界均已存档，可继续观察恢复过程。</p><div class="space">',
        '</table><p>Day one may include grain delivered in the previous cycle. Both worlds have been saved so you can follow the recovery.</p><div class="space">',
      ) +
      btn("load", L("进入对照组", "Open control"), a.id, "solid") +
      btn("load", L("进入停运组", "Open shutdown"), b.id, "solid") +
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
  if (a === "reload") {
    location.reload();
    return;
  }
  if (a === "export") {
    (await webGame).download();
    return;
  }
  if (a === "guide" && (await act("pause"))) {
    show(
      L("河湾市 · 网页试玩", "Riverbend · Web playtest"),
      '<div class="notice">' +
        L(
          "你管理独立的模拟世界。点击播放，或单步推进一天。点地图上的建筑和行人，可以查看企业和居民。",
          "This is your own world. Press play or step forward one day. Select a building or a pedestrian to inspect a firm or resident.",
        ) +
        "</div>" +
        "<h3>" +
        L("两项试玩任务", "Two things to try") +
        "</h3><p>" +
        L(
          "① 点击入住，自建角色或扮演居民。在房间安排一天，或进入交易所下单并收盘。",
          "1. Move in as a new character or an existing resident. Plan your day or trade and close the session.",
        ) +
        "</p><p>" +
        L(
          "② 运行 30 天平行实验。比较停运前后食品库存、工资和股价。在世界菜单可以切换分支。",
          "2. Run a 30-day experiment. Compare food, wages and prices after a freight shutdown. Switch branches in the world menu.",
        ) +
        "</p><p>" +
        L(
          "网页使用预生成的 OpenTTD 路线和浏览器撮合。存档仅保存在此浏览器。清除网站数据会丢失进度。",
          "The web version uses recorded OpenTTD routes and a browser matching engine. Saves stay in this browser. Clearing site data removes them.",
        ) +
        "</p><p>" +
        L(
          "反馈请附操作步骤、模拟日期和设备。GitHub 反馈公开可见，请勿填写个人信息。",
          "For feedback, include steps, game day and device. GitHub issues are public. Leave out personal information.",
        ) +
        '</p><div class="space">' +
        btn("close", L("继续游戏", "Play"), "", "solid") +
        '<a href="https://github.com/werneryang/mega-game/issues/new" target="_blank" rel="noopener noreferrer">' +
        L("提交反馈 ↗", "Give feedback ↗") +
        "</a></div>",
    );
    return;
  }
  if (a === "language") {
    switchLanguage();
    return;
  }
  if (a === "close") {
    dialog.close();
    return;
  }
  if (!s) return;
  if (browserMode && a === "away") {
    if (await act("pause")) awaySettings();
    return;
  }
  if (browserMode && a === "away-report") return awayReport(i);
  if (browserMode && a === "away-save") {
    const minutes = [0, 1, 5, 10, 30, 60, 1440][fieldNumber("minutes")];
    const goal = s.role ? fieldNumber("policy") - 1 : -1;
    if (await act("away", { minutes, goal })) {
      dialog.close();
      toast(L("离线设置已保存", "Offline settings saved"));
    }
    return;
  }
  if (a.startsWith("life-")) return lifeAction(a, i);
  if (a === "venue") {
    if (b.dataset.i) stock = i;
    return showMarket();
  }
  if (s.live && ["play", "next", "jump", "experiment"].includes(a)) {
    return showMarket(
      L(
        "请先收盘结算，再推进城市时间或开始实验。",
        "Close the trading session before advancing time or running an experiment.",
      ),
    );
  }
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
      L("推进模拟时间", "Advance time"),
      L(
        '<p>每天都会结算生产、消费、工资和证券交易。运行结束后暂停。</p><div class="options">',
        '<p>Production, spending, wages and trading settle daily. The simulation pauses at the end.</p><div class="options">',
      ) +
        [7, 30, 365]
          .map((n) => btn("days", "+" + n + L(" 天", " days"), n))
          .join("") +
        "</div>",
    );
  }
  if (a === "days") {
    show(
      L("正在运行", "Running"),
      L('<div class="wait">推进 ', '<div class="wait">Advancing ') +
        i +
        L(" 天，核对每日账目…</div>", " days and checking the ledger…</div>"),
    );
    if (await act("step", { days: i })) dialog.close();
  }
  if (a === "save" && (await act("save")))
    toast(
      s.live
        ? L("已保存盘中委托与进度", "Session and orders saved")
        : L("已保存第 ", "Saved day ") +
            s.day +
            L(" 天 · 左上角可读取", " · Open the world menu to load"),
    );
  if (a === "saves") {
    if (await act("pause"))
      show(
        L("世界存档", "Saved worlds"),
        (browserMode
          ? "<p>" +
            (data.durable
              ? L(
                  "此浏览器会自动保存。切换前会保留原世界，清除网站数据会删除存档。",
                  "Saved in this browser. Switching keeps the previous world. Clearing site data deletes your saves.",
                )
              : L(
                  "当前浏览器禁用存储，刷新即丢失进度。",
                  "Storage is disabled. Refreshing will lose this session.",
                )) +
            "</p>"
          : L(
              "<p>读取时自动保留切换前的世界。存档位于本机。</p>",
              "<p>Your current world is saved before you switch. Saves are stored on this computer.</p>",
            )) +
          (!s.live
            ? btn(
                "fresh",
                L("新建阶段 2 世界 · 第 30 天", "New phase 2 world · Day 30"),
                "",
                "enterMarket",
              )
            : "") +
          data.saves
            .map((v) =>
              btn(
                "load",
                "<span>" +
                  worldName(v.name) +
                  L(" · 第 ", " · Day ") +
                  v.day +
                  L(" 天</span>", "</span>") +
                  ico("more", 16),
                v.id,
                "row",
              ),
            )
            .join("") +
          (browserMode
            ? btn(
                "export",
                L("导出当前世界 JSON", "Export world as JSON"),
                "",
                "link",
              )
            : L(
                '<p><a href="/api/export" download="world.json">导出当前世界 JSON</a></p>',
                '<p><a href="/api/export" download="world.json">Export world as JSON</a></p>',
              )),
      );
  }
  if (a === "load" || a === "fresh") {
    if (await act(a, { id: i })) {
      dialog.close();
      enterView(s.role ? "room" : "");
      if (a === "fresh") welcome();
      else toast(L("已进入 ", "Loaded ") + worldName(data.name));
    }
  }
  if (a === "experiment" && (await act("pause"))) {
    if (s.stops.some(([a, b]) => b > s.day + 1))
      show(
        L("本轮停运尚未结束", "Freight is still suspended"),
        L("<p>车队将在第 ", "<p>The fleet resumes on day ") +
          s.stops.at(-1)[1] +
          L(
            " 天复运。请继续推进时间，或从存档中切换世界。</p>",
            ". Advance time or load a different world.</p>",
          ),
      );
    else experiments();
  }
  if (a === "length") {
    duration = i;
    experiments();
  }
  if (a === "intervene") {
    show(
      L("正在建立分支", "Creating a branch"),
      L(
        '<div class="wait">保存起点，停驶 3 辆货车…</div>',
        '<div class="wait">Saving the baseline and stopping three trucks…</div>',
      ),
    );
    if (await act("intervene", { duration })) {
      dialog.close();
      tab = 0;
      detail = "";
      render(true);
      toast(
        L(
          "已进入停运首日 · 点击播放观察后续变化",
          "First day of the shutdown · Press play to follow events",
        ),
      );
    }
  }
  if (a === "run") {
    show(
      L("实验进行中", "Running comparison"),
      L(
        '<div class="wait">正在结算两个世界的货运与交易…</div>',
        '<div class="wait">Settling freight and trades in both worlds…</div>',
      ),
    );
    let result = await act("experiment", { duration });
    if (result) compare(result.experiment);
  }
};
document.onkeydown = (e) => {
  if (
    e.code === "Space" &&
    !dialog.open &&
    !$("#venue").open &&
    !["INPUT", "BUTTON"].includes(e.target.tagName)
  ) {
    e.preventDefault();
    $("#play").click();
  }
};
function applyLanguage() {
  firms = L(companyNames, companyNamesEN);
  styles = L(strategies, strategiesEN);
  homes = L(districts, districtsEN);
  document.documentElement.lang = L("zh-CN", "en");
  document.title = L("市场宇宙 · 河湾市", "Market Universe · Riverbend");
  $("#brandName").innerHTML = L(
    "市场宇宙<small>MARKET UNIVERSE</small>",
    "Market Universe<small>RIVERBEND</small>",
  );
  $(".cityName").textContent = L("河湾市", "Riverbend");
  if (browserMode) {
    $("#directoryLink").href = L("/", "/en/");
    $("#directoryLink").textContent = L("← 公开项目导航", "← Public projects");
    $("#directoryInfo").textContent = L(
      "网页版 · 进度保存在此浏览器",
      "Web · Saves in this browser",
    );
  }
  $("#guide").hidden = !browserMode;
  $("#guide").textContent = L("试玩与反馈", "Playtest & help");
  $("#language").textContent = L("EN", "中文");
  $("#language").lang = L("en", "zh-CN");
  $("#language").title = L("Switch to English", "切换到中文");
  $("#language").setAttribute("aria-label", $("#language").title);
  $("#play").title = L("运行或暂停 · 空格", "Play or pause · Space");
  $("#next").innerHTML = ico("next");
  $("#next").title = L("推进一天", "Advance one day");
  $("#next").setAttribute("aria-label", $("#next").title);
  $("#jump").title = L("快速推进", "Fast forward");
  $("#jump").textContent = L("+7 天", "+7 days");
  $("#save").innerHTML = ico("save") + L("存档", "Save");
  $("#center").innerHTML = ico("center");
  $("#center").title = L("回到中心", "Recenter");
  $("#center").setAttribute("aria-label", $("#center").title);
  $("[data-act=in]").setAttribute("aria-label", L("放大", "Zoom in"));
  $("[data-act=out]").setAttribute("aria-label", L("缩小", "Zoom out"));
  $("#experiment").innerHTML = ico("flask") + L("平行实验", "Experiment");
  $("#venue").setAttribute(
    "aria-label",
    L("河湾证券交易所", "Riverbend Exchange"),
  );
  city.refreshLabels();
}
function switchLanguage() {
  english = !english;
  if (linkedLanguage) {
    const url = new URL(location.href);
    url.searchParams.set("lang", L("zh", "en"));
    history.replaceState(history.state, "", url);
  }
  try {
    localStorage.setItem(languageKey, L("zh-CN", "en"));
  } catch {}
  $("#toast").style.display = "none";
  applyLanguage();
  if (data) render();
}
applyLanguage();
act().then(() => {
  if (data?.speed) speed = data.speed;
  if (data?.showReport) {
    if (s.role) enterView("room");
    awayReport();
  } else if (data?.awayError) awayFailure();
  else if (data) firstVisit();
  if (data?.durable === false)
    toast(
      L(
        "临时模式 · 刷新后进度将丢失",
        "Storage unavailable · Progress is temporary",
      ),
    );
});
setInterval(() => {
  if (!busy && data?.speed && !dialog.open) act();
}, 350);

function awayFailure() {
  show(
    L("离线补算未保存", "Offline progress not saved"),
    "<p>" +
      L(
        "原世界未被覆盖。请检查存储空间，或关闭其他标签页后刷新。",
        "The original world was not overwritten. Check available storage or close other tabs and refresh.",
      ) +
      "</p>",
  );
}
if (browserMode) {
  async function resumeAway() {
    if (document.hidden || !data) return;
    if (busy) {
      setTimeout(resumeAway, 100);
      return;
    }
    const rev = data.revision;
    const value = await act("resume");
    if (value?.showReport) awayReport();
    else if (value?.awayError) awayFailure();
    else if (value && value.revision !== rev) {
      dialog.close();
      $("#venue").close();
      enterView(s.role ? "room" : "");
      toast(L("已同步其他标签页的进度", "Updated from another tab"));
    }
  }
  document.addEventListener("visibilitychange", resumeAway);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) resumeAway();
  });
}
