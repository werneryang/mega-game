// All three views read the same settled city. Only join and plan change it.
const playerId = () => s.role?.id ?? 0;
const skins = ["#ffdbac", "#e7a979", "#bf8057", "#855138"],
  shirts = ["#ebac44", "#e8785a", "#328988", "#7861a0"];
function appearance(role) {
  const look = role?.look ?? { shirt: role.id % 4, skin: 0, hair: role.id % 4 };
  return { shirt: shirts[look.shirt], skin: skins[look.skin], hair: look.hair };
}
function portrait(role) {
  const { shirt, skin, hair } = appearance(role);
  const cut = [
    "M12 27Q8 5 31 6Q53 4 52 29L46 26L43 17Q30 25 16 23L15 30Z",
    "M11 40Q3 5 32 5Q58 5 53 40L46 44V24Q28 23 23 15L16 25V44Z",
    "M12 30Q2 26 9 16Q8 8 18 8Q25 -2 32 6Q46 1 49 11Q61 13 54 29L46 27L42 19Q37 26 28 20Q18 25 16 22V30Z",
    "M11 32Q5 9 21 8L19 3L32 7L44 2L43 8Q56 11 52 30L46 27L42 17L34 22L25 18L16 26V32Z",
  ][hair];
  return `<svg viewBox="0 0 64 64" class="lifeFace" aria-hidden="true"><path fill="${shirt}" d="M5 64Q6 46 32 46T59 64"/><path d="M22 48L32 58L42 48" fill="#fff8d8"/><rect x="26" y="40" width="12" height="12" rx="6" fill="${skin}"/><rect x="10" y="27" width="44" height="9" rx="4" fill="${skin}"/><rect x="15" y="10" width="34" height="36" rx="15" fill="${skin}"/><path fill="#423735" d="${cut}"/><path stroke="#392f30" stroke-width="3" stroke-linecap="round" d="M24 29v2M40 29v2"/><path stroke="#763f30" stroke-width="1.8" stroke-linecap="round" fill="none" d="M28 37q4 4 8 0"/></svg>`;
}
function roomArt(role) {
  return `<div class="lifeArt" aria-hidden="true"><svg viewBox="0 0 350 115">
 <rect width="350" height="115" fill="#f4dfb7"/><path fill="#edd1a4" d="M0 0h35v115H0zM350 0h-49l-48 115h97z"/>
 <rect x="13" y="9" width="152" height="81" rx="3" fill="#fffaf0"/><path fill="#a5dbdf" d="M18 14h142v70H18z"/><circle fill="#fff0a6" cx="123" cy="31" r="13"/>
 <path d="M18 61Q52 27 91 56Q127 34 160 56V85H18" fill="#80b59a"/>
 <path d="M18 60h24v-16h18v10h20v15h25V50h20v14h35v21H18" fill="#ffe8b1"/>
 <path fill="#d87454" d="M34 45l17-15 16 15zM91 53l25-15 18 15z"/><path stroke="#56888d" stroke-width="5" stroke-dasharray="5 5" d="M45 52h14m43 8h21m-75 4h14"/>
 <path fill="#5c9d70" d="M18 72q12-19 25 0q17-16 32 0q17-14 23 1q16-9 30 1q22-21 32-7v18H18"/>
 <path stroke="#fffaf0" stroke-width="5" d="M86 11v74M12 86h156"/>
 <path stroke="#875d43" stroke-width="5" d="M250 28h86"/><path stroke="#428483" stroke-width="9" d="M262 26V8m22 18l-5-16"/><path stroke="#c16850" stroke-width="8" d="M270 26V5"/>
 <path d="M309 18q-21-2-15-14q13 0 15 14q3-18 16-14q-1 10-16 14" fill="#41956a"/><path fill="#dc8653" d="M300 15h18l-3 11h-12z"/>
 <path d="M0 94h350v21H0" fill="#c38d5d"/><path stroke="#996547" stroke-width="5" d="M0 103h350"/>
 <rect x="207" y="44" width="84" height="47" rx="4" fill="#385257"/><path stroke="#7ce2b9" stroke-width="3" fill="none" d="M216 77l14-13 10 6 12-17 15 10 14-11"/><path stroke="#32494c" stroke-width="6" d="M249 90v6m-18 0h36"/>
 <path fill="#fff8de" d="M302 79h17v12q-8 9-17 0z"/><circle cx="320" cy="85" r="4" fill="none" stroke="#fff8de" stroke-width="3"/>
 <path fill="#2c855e" d="M29 93Q-5 68 10 61Q26 67 29 93Q11 45 29 42Q42 47 29 93Q39 54 55 62Q58 76 29 93"/><path fill="#de7351" d="M12 84h34l-5 29H17z"/>
 </svg>${portrait(role)}</div>`;
}
const lifeKey = "market-universe.welcomed";
function welcome() {
  show(
    L("欢迎来到河湾市", "Welcome to Riverbend"),
    roomArt({ id: 2 }) +
      `<p>${L("第 " + s.day + " 天 · 100 位居民。选一个身份在这里生活，也可以先看看城市。", "Day " + s.day + " · 100 residents. Move in or explore the city first.")}</p>` +
      btn(
        "life-create",
        L("创建自己的角色", "Create a character"),
        "",
        "enterMarket",
      ) +
      btn("life-pick", L("扮演已有居民", "Play as a resident"), "", "lifeAlt") +
      '<div class="space">' +
      btn("life-city", L("上帝视角", "City view")) +
      btn("life-study", L("研究视角", "Research")) +
      btn("life-language", L("English", "中文"), "", "link") +
      "</div>",
  );
  try {
    localStorage.setItem(lifeKey, "1");
  } catch {}
}
function firstVisit() {
  if (s.role) {
    enterView("room");
    return;
  }
  if (s.live || data.speed) return;
  try {
    if (localStorage.getItem(lifeKey)) return;
  } catch {}
  welcome();
}
function lifeSelect(field, label, items, index) {
  return `<label>${label}<select id="life-${field}">${items.map((text, i) => `<option value="${i}" ${i === index ? "selected" : ""}>${text}</option>`).join("")}</select></label>`;
}
const fieldNumber = (k) => Number($("#life-" + k).value);
const lookFromForm = () => ({
  hair: fieldNumber("hair"),
  skin: fieldNumber("skin"),
  shirt: fieldNumber("shirt"),
});
function characterForm(custom, slot = 0) {
  const list = s.people.map((p, i) => `${i + 1} · ${p.name} · ${firms[p.job]}`);
  const form = custom
    ? `<label>${L("角色名", "Character name")}<input id="life-name" maxlength="16" required autocomplete="off" placeholder="${L("给自己起个名字", "Choose a name")}"></label>
 <div class="lifeGrid three">${lifeSelect("hair", L("发型", "Hair"), L(["短发", "齐肩", "卷发", "翘发"], ["Short", "Bob", "Curls", "Spiky"]), 0)}
 ${lifeSelect("skin", L("肤色", "Skin"), L(["浅色", "蜜色", "棕色", "深色"], ["Light", "Tan", "Brown", "Deep"]), 1)}
 ${lifeSelect("shirt", L("衣服", "Shirt"), L(["琥珀", "珊瑚", "松绿", "藤紫"], ["Amber", "Coral", "Teal", "Violet"]), 2)}</div>
 <div class="lifeGrid">${lifeSelect("job", L("工作单位", "Employer"), firms.slice(0, 5), 2)}
 ${lifeSelect("home", L("居住社区", "District"), homes, 5)}
 ${lifeSelect("style", L("自动投资策略", "Auto strategy"), styles, 0)}
 ${lifeSelect("risk", L("交易意愿", "Trading activity"), L(["谨慎", "适中", "积极"], ["Low", "Medium", "High"]), 1)}</div>${mindForm()}`
    : lifeSelect("slot", L("选择一位市民", "Choose a resident"), list, slot);
  show(
    custom
      ? L("创建角色", "Create a character")
      : L("扮演已有居民", "Play as a resident"),
    `<div class="lifeForm">${form}<div id="lifePreview"></div><small>${L("沿用该居民的岗位和资产。系统会保存「入住前」的世界，读取它可重新选择。", "Keep this resident’s job and assets. Load the “Before move-in” save to choose again.")}</small><p id="lifeError" role="alert"></p>
 <div class="space">${btn("life-back", L("返回", "Back"))}${btn("life-join", L("确认入住", "Move in"), "", "enterMarket")}</div></div>`,
  );
  $(".lifeForm").onchange = preview;
  if (custom)
    $("#life-name").oninput = () => {
      $("#lifeError").textContent = "";
      preview();
    };
  preview();
}
function preview() {
  const custom = !!$("#life-name"),
    i = fieldNumber(custom ? "job" : "slot"),
    p = s.people[i];
  $("#lifePreview").innerHTML =
    `<div class="notice lifeProfile">${portrait(custom ? { look: lookFromForm() } : { id: i })}<div><b><span id="lifePreviewName"></span> · ${firms[p.job]}</b><br>${custom ? L("岗位来源 · ", "Original resident · ") + p.name + "<br>" : homes[p.home] + " · "}${L("现金 ", "Cash ")}${money(s.cash[i])}<br>MILL ${p.shares[0]}　LINK ${p.shares[1]}</div></div>`;
  $("#lifePreviewName").textContent = custom
    ? $("#life-name").value.trim() || L("新居民", "New resident")
    : p.name;
}
function planDialog(visitId) {
  const c = s.role.plan ?? {
      work: true,
      food: true,
      service: false,
      visit: -1,
    },
    i = playerId();
  const checkbox = (key, text) =>
    `<label class="lifeCheck"><input id="life-${key}" type="checkbox" ${c[key] ? "checked" : ""}>${text}</label>`;
  const options = s.people
    .map((p, j) =>
      i === j
        ? ""
        : `<option value="${j}" ${j === (visitId ?? c.visit) ? "selected" : ""}>${p.name} · ${firms[p.job]}</option>`,
    )
    .join("");
  show(
    L("安排第 " + (s.day + 1) + " 天", "Plan day " + (s.day + 1)),
    `<div class="lifeForm">
 ${checkbox("work", L("去上班 · ", "Work · ") + firms[s.people[i].job])}
 ${checkbox("food", L("街角商店买餐 · 25", "Buy a meal · 25"))}
 ${checkbox("service", L("到工坊消费 · 9.50", "Visit the workshop · 9.50"))}
 <label>${L("拜访居民，交换消息并设为联系人", "Visit, share news and set your contact")}<select id="life-visit"><option value="-1">${L("不拜访", "No visit")}</option>${options}</select></label>
 <p>${L("不上班则无薪。先买餐再去工坊，缺货或余额不足会跳过。安排只生效一天，之后恢复自动生活。", "Time off is unpaid. Meals come first. Purchases require stock and cash. After one day, routines resume.")}</p>
 ${btn("life-confirm", L("保存安排", "Save plan"), "", "enterMarket")}
 ${btn("life-auto", L("恢复自动生活", "Return to automatic routine"), "", "lifeAlt")}</div>`,
  );
}

function routine(c) {
  if (!c) return L("自动生活", "Automatic routine");
  return [
    c.work ? L("上班", "Work") : L("休假", "Day off"),
    c.food && L("买餐", "Meal"),
    c.service && L("工坊", "Workshop"),
    c.visit >= 0 && L("拜访 ", "Visit ") + s.people[c.visit].name,
  ]
    .filter(Boolean)
    .join(" · ");
}
function diary(r) {
  const c =
      r.plan ??
      (r.routine
        ? { work: r.routine[2], visit: r.routine[5], food: true }
        : null),
    service = r.spend % 2500 === 950;
  const entries = [
    c && !c.work
      ? L("休假", "Day off")
      : L("工资 +", "Wages +") + money(r.income),
    r.spend >= 2500
      ? L("买餐 −25", "Meal −25")
      : c?.food
        ? L("未买到餐", "Meal unavailable")
        : L("未买餐", "No meal"),
    service
      ? L("工坊 −9.50", "Workshop −9.50")
      : c?.service && L("工坊余额不足", "Workshop skipped"),
    c?.visit >= 0 && L("拜访了 ", "Visited ") + s.people[c.visit].name,
    r.fills > 0 && L("证券成交 " + r.fills + " 笔", "Trades " + r.fills),
    displayText(r.news),
  ];
  return `<div class="lifeEntry"><b>${L("第 " + r.day + " 天", "Day " + r.day)}</b><span>${entries.filter(Boolean).join(" · ")}</span></div>`;
}
function room() {
  const i = playerId(),
    p = s.people[i],
    r = s.role,
    friend = s.people[p.friend];
  return (
    title(
      p.name,
      btn(
        "life-locate",
        ico("center", 14) + L("地图定位", "Find me"),
        "",
        "link",
      ),
    ) +
    roomArt(r) +
    (browserMode
      ? btn("away", L("离线设置与报告", "Offline settings & report"), 0, "link")
      : "") +
    `<div class="space">${btn("firm", homes[p.home] + " · " + firms[p.job] + " ›", p.job, "link")}<b>${L("现金 ", "Cash ")}${money(s.cash[i])}</b></div>
 <div class="lifePlan"><div class="space"><b>${L("第 " + (s.day + 1) + " 天", "Day " + (s.day + 1))}</b>${s.live ? chip(L("盘中交易", "Trading")) : btn("life-plan", L("安排日程", "Plan day"), "", "link")}</div>${routine(r.plan)}
 <div class="lifeGrid">${btn(s.live ? "venue" : "next", s.live ? L("返回交易所", "Trading") : L("过一天", "Next day"), "", "enterMarket")}${s.live ? btn("save", L("存档", "Save"), "", "lifeAlt") : btn("venue", L("买卖股票", "Trade"), "", "lifeAlt")}</div></div>` +
    (r.log.length
      ? diary(r.log[0])
      : `<p>${L("刚入住。安排明天，或直接过一天查看生活记录。", "Plan tomorrow or advance a day to start your diary.")}</p>`) +
    btn(
      "person",
      L("我的流水与持仓", "My activity & shares") + " ›",
      i,
      "lifeAlt",
    ) +
    mindPanel(p, true) +
    group(
      L("身边的人", "My contact"),
      btn(
        "person",
        friend.name + " · " + firms[friend.job] + " ›",
        p.friend,
        "row",
      ) +
        row(
          L("今日工资 / 消费", "Wages / spending"),
          money(friend.income) + " / " + money(friend.spend),
        ) +
        btn("life-visit", L("明天去拜访", "Plan a visit"), p.friend, "link"),
      btn("tab", L("全市居民", "Everyone"), 2, "link"),
    ) +
    group(
      L("河湾晨报", "Riverbend Daily"),
      stories(2),
      btn("tab", L("更多", "More"), 3, "link"),
    ) +
    (r.log.length > 1
      ? group(
          L("生活记录 · 近 14 天", "Diary · Last 14 days"),
          r.log.slice(1).map(diary).join(""),
        )
      : "")
  );
}
// The shared city shows aggregate indicators only, never personal balances.
function healthRows(day, line) {
  const h = day.health;
  if (!h)
    return (
      "<p>" +
      L("下一次收盘后开始统计。", "Tracking starts at the next close.") +
      "</p>"
    );
  const pair = (a, b) => a + " / " + b;
  return (
    line(L("售餐 / 备餐", "Sold / offered"), pair(day.sold, day.meals)) +
    line(
      L("未买到餐 / 其中缺钱", "Missed / short of cash"),
      pair(h.missed, h.unaffordable),
    ) +
    line(L("连续停供天数", "Days without sales"), h.outage) +
    line(L("工资不足人数", "Underpaid workers"), h.cuts) +
    line(L("贷款到顶企业", "At credit limit"), h.atLimit + " / 5") +
    line(L("有债且现金不足还本", "Debt above cash"), h.exposed + " / 5") +
    line(
      L("连续 30 天无成交人数", "No fills for 30 days"),
      h.samples < 30 ? L("统计中", "Tracking") : h.idle,
    ) +
    line(
      L("车队 / 补运（吨）", "Fleet / extra (t)"),
      pair(day.received - h.extra, h.extra),
    ) +
    line(
      L("代销餐数 / 维护单数", "Consigned / repairs"),
      pair(h.consigned, h.maintenance),
    ) +
    line(L("MILL / LINK 成交股数", "MILL / LINK volume"), pair(...day.volume))
  );
}
function study() {
  const rows = t.slice(-30);
  return (
    title(L("城市研究", "Research"), chip("D" + rows[0].day + " – D" + s.day)) +
    btn(
      "experiment",
      L("做停运对照实验", "Compare a freight shutdown"),
      "",
      "enterMarket",
    ) +
    (browserMode
      ? btn(
          "away",
          L("离线暂停 · 设置与报告", "Offline paused · Settings & report"),
          0,
          "link",
        )
      : "") +
    group(L("城市健康", "City health"), healthRows(last, row)) +
    societyPanel() +
    group(
      L("工资与消费", "Wages and spending"),
      `<div class="legend"><i></i>${L("工资", "Wages")}<i></i>${L("消费", "Spending")}</div><div class="chart">${chart(
        rows.map((r) => r.wages),
        false,
        rows.map((r) => r.spend),
        rows[0].day,
      )}</div>` +
        row(
          L("今日食品销量", "Meals sold today"),
          last.sold + " / " + last.meals,
        ) +
        row(L("已获悉最新预警", "Alert reach"), last.reach + " / 100"),
      btn("accounts", L("账本", "Ledger"), 0, "link"),
    ) +
    group(
      L("食品库存", "Food stock"),
      `<div class="chart">${chart(
        rows.map((r) => r.grain),
        false,
        null,
        rows[0].day,
        1,
      )}</div>` +
        row(L("今日运抵", "Delivered today"), last.received + L(" 吨", " t")) +
        row(
          L("今日成交股数", "Shares traded"),
          last.volume[0] + last.volume[1],
        ),
      btn("trades", L("逐笔成交", "Trades"), 0, "link"),
    ) +
    btn("saves", L("世界存档与导出", "Saved worlds & export"), "", "lifeAlt")
  );
}
function lifeNavigation() {
  const mode =
    detail === "room" ? "room" : detail === "study" ? "study" : "city";
  const options = [
    ["room", s.role ? L("我的房间", "My room") : L("入住", "Move in"), "users"],
    ["city", L("上帝视角", "City view"), "city"],
    ["study", L("研究视角", "Research"), "flask"],
  ];
  $("#modes").innerHTML = options
    .map(([key, label, icon]) =>
      btn(
        "life-" + key,
        ico(icon, 15) + label,
        "",
        key === mode ? "active" : "",
      ),
    )
    .join("");
  $("#tabs").hidden = mode !== "city";
}
function enterView(view) {
  if (dialog.open) dialog.close();
  previous = [];
  tab = 0;
  detail = view;
  query = "";
  render(true);
  if (innerWidth <= 730) {
    if (view) $("aside").scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }
}
async function lifeAction(a, i) {
  if (a === "life-locate") {
    city.locate(playerId());
    if (innerWidth <= 730) window.scrollTo(0, 0);
    return;
  }
  if (a === "life-language") {
    switchLanguage();
    welcome();
    return;
  }
  if (a === "life-city" || a === "life-study")
    return enterView(a === "life-city" ? "" : "study");
  if (a === "life-room" && s.role) return enterView("room");
  if (busy) return;
  if (s.live)
    return showMarket(L("请先完成收盘。", "Please close the session first."));
  if (
    ["life-room", "life-pick", "life-plan", "life-visit"].includes(a) &&
    !dialog.open
  ) {
    if (!(await act("pause"))) return;
  }
  if (a === "life-room" || a === "life-back") return welcome();
  if (a === "life-create" || a === "life-pick")
    return characterForm(a === "life-create", i);
  if (a === "life-plan" || a === "life-visit")
    return planDialog(a === "life-visit" ? i : undefined);
  if (a === "life-join") {
    const input = $("#life-name");
    const id = fieldNumber(input ? "job" : "slot");
    let custom;
    if (input) {
      const name = input.value.trim();
      if (!/^[A-Za-z0-9一-鿿][A-Za-z0-9一-鿿 ·-]{0,15}$/u.test(name)) {
        $("#lifeError").textContent = L(
          "请输入 1 到 16 个汉字、英文字母或数字，首字之后可用空格、间隔号或短横线。",
          "Use 1–16 Chinese characters, English letters or numbers. Spaces, middle dots and hyphens are allowed after the first character.",
        );
        input.focus();
        return;
      }
      if (!$("#life-age").reportValidity()) return;
      custom = {
        age: fieldNumber("age"),
        ...Object.fromEntries(
          Object.keys(traitsUI()).map((k) => [k, fieldNumber(k)]),
        ),
        name,
        ...lookFromForm(),
        home: fieldNumber("home"),
        style: fieldNumber("style"),
        risk: [35, 65, 95][fieldNumber("risk")],
      };
    }
    if (await act("join", { id, custom, revision: data.revision }))
      enterView("room");
  }
  if (a === "life-confirm" || a === "life-auto") {
    const plan =
      a === "life-auto"
        ? null
        : {
            work: $("#life-work").checked,
            food: $("#life-food").checked,
            service: $("#life-service").checked,
            visit: fieldNumber("visit"),
          };
    if (await act("plan", { plan, revision: data.revision })) enterView("room");
  }
}

function traitsUI() {
  return {
    goal: [
      L("人生目标", "Life goal"),
      L(
        ["积累财富", "发展事业", "经营友情", "享受生活"],
        ["Savings", "Career", "Friendship", "Comfort"],
      ),
    ],
    drive: [
      L("工作态度", "Work ethic"),
      L(["随性", "平衡", "勤奋"], ["Relaxed", "Balanced", "Driven"]),
    ],
    social: [
      L("社交性格", "Social style"),
      L(["内向", "随和", "外向"], ["Quiet", "Easygoing", "Outgoing"]),
    ],
    thrift: [
      L("消费习惯", "Spending"),
      L(["大方", "适度", "节俭"], ["Generous", "Moderate", "Frugal"]),
    ],
    talent: [
      L("学习能力", "Learning"),
      L(["慢热", "普通", "敏捷"], ["Gradual", "Steady", "Quick"]),
    ],
  };
}
function mindForm() {
  return (
    '<div class="lifeGrid"><label>' +
    L("起始年龄", "Starting age") +
    '<input id="life-age" type="number" min="18" max="85" value="26" required></label>' +
    Object.entries(traitsUI())
      .map(([k, [label, options]]) => lifeSelect(k, label, options, 1))
      .join("") +
    "</div><p>" +
    L(
      "勤奋会推迟休息，外向更常拜访，节俭会减少消费。体力和收支也会改变每天的决定。",
      "Drive delays rest, outgoing people visit more, and thrift reduces spending. Energy and finances also affect choices.",
    ) +
    "</p>"
  );
}
function motivations() {
  return [
    ...traitsUI().goal[1],
    L("恢复体力", "Recovery"),
    L("手动安排", "Your plan"),
  ];
}
function mindPanel(p, short = false) {
  const m = p.mind;
  if (!m) return "";
  const labels = traitsUI(),
    reasons = motivations();
  const latest = m.memory[0];
  const meters = [
    ["energy", L("体力", "Energy")],
    ["mood", L("心情", "Mood")],
    ["skill", L("技能", "Skill")],
    ["lonely", L("孤独感", "Loneliness")],
  ];
  const bars =
    '<div class="mindBars">' +
    meters
      .map(
        ([k, label]) =>
          "<div>" +
          label +
          " <b>" +
          m[k] +
          '</b><meter max="100" value="' +
          m[k] +
          '" aria-label="' +
          label +
          '"></meter></div>',
      )
      .join("") +
    "</div>";
  const summary = latest
    ? "<p>" +
      L("今日优先 · ", "Priority · ") +
      reasons[latest[1]] +
      " · " +
      (latest[2] ? L("出勤", "Worked") : L("休息", "Rested")) +
      "</p>"
    : "";
  const header =
    labels.goal[1][m.goal] +
    " · " +
    (m.age + Math.floor(m.days / 365)) +
    L(" 岁", " yrs");
  if (short)
    return group(
      header,
      bars + summary,
      btn("person", L("决策记录", "Decisions"), playerId(), "link"),
    );
  return (
    group(
      header,
      bars +
        summary +
        "<p>" +
        ["drive", "social", "thrift", "talent"]
          .map((k) => labels[k][0] + " · " + labels[k][1][m[k]])
          .join(" / ") +
        "</p>" +
        row(L("财务压力", "Money stress"), m.stress + " / 10") +
        row(L("联系人信任度", "Contact trust"), m.trust + " / 100") +
        row(L("累计拜访", "Visits made"), m.visits),
    ) +
    group(
      L("近 7 天的决定", "Decisions · Last 7 days"),
      m.memory
        .map(
          ([d, focus, work, food, service, visit, net]) =>
            '<div class="lifeEntry"><b>D' +
            d +
            "</b><span>" +
            [
              reasons[focus],
              work ? L("上班", "Work") : L("休息", "Rest"),
              food ? L("买餐", "Meal") : L("未买餐", "No meal"),
              service && L("工坊", "Workshop"),
              visit >= 0 && L("拜访 ", "Visit ") + s.people[visit].name,
              L("工资减消费 ", "Wages less spending ") + money(net),
            ]
              .filter(Boolean)
              .join(" · ") +
            "</span></div>",
        )
        .join("") ||
        "<p>" +
          L(
            "推进一天，查看第一条记录。",
            "Advance a day for the first entry.",
          ) +
          "</p>",
    )
  );
}
function societyPanel() {
  const rows = t.filter((r) => r.society).slice(-30);
  if (!s.people[0].mind) return "";
  const labels = traitsUI().goal[1];
  return group(
    L("居民自主生活", "Resident life"),
    (rows.length
      ? row(
          L("今日出勤 / 拜访", "Working / visits"),
          last.society.working + " / " + last.society.visits,
        ) + row(L("平均心情", "Mean mood"), last.society.mood + " / 100")
      : "") +
      (rows.length > 1
        ? '<div class="legend"><i></i>' +
          L("出勤人数", "Working") +
          "<i></i>" +
          L("平均心情", "Mean mood") +
          '</div><div class="chart">' +
          chart(
            rows.map((r) => r.society.working),
            false,
            rows.map((r) => r.society.mood),
            rows[0].day,
            1,
          ) +
          "</div>"
        : "") +
      labels
        .map((label, i) =>
          row(label, s.people.filter((p) => p.mind.goal === i).length),
        )
        .join(""),
    btn("tab", L("居民档案", "Profiles"), 2, "link"),
  );
}

// Browser-only offline controls. Reports contain settled values, not forecasts.
function awayLabel() {
  if (!browserMode) return;
  const paused =
    detail === "study" || s.live || !data.clockOK || !data.away.minutes;
  $("#directoryInfo").textContent =
    (data.report ? L("报告 · ", "Report · ") : "") +
    (paused
      ? L("离线暂停", "Offline paused")
      : L(
          "离线 " + data.away.minutes + " 分钟/天",
          "Offline " + data.away.minutes + "m/day",
        )) +
    " ⚙";
}
function awaySettings() {
  const a = data.away;
  const rates = [0, 1, 5, 10, 30, 60, 1440];
  const blocked = detail === "study" || s.live;
  show(
    L("离线演化", "Offline progress"),
    '<div class="lifeForm">' +
      (data.report
        ? btn(
            "away-report",
            L("查看上次离线报告", "Last offline report"),
            0,
            "enterMarket",
          )
        : "") +
      "<p>" +
      L(
        "进度保存在此浏览器。切到后台或关闭网页后，下次回来按离开时间逐日补算。播放键只控制前台。",
        "Saves stay in this browser. On return, the game simulates the time spent away, day by day. Play controls only the foreground.",
      ) +
      "</p>" +
      (blocked
        ? '<div class="notice">' +
          L(
            "研究视角和盘中交易期间，离线演化暂停。",
            "Offline progress pauses in Research and during live trading.",
          ) +
          "</div>"
        : "") +
      lifeSelect(
        "minutes",
        L("现实多久等于游戏一天", "Real time per game day"),
        rates.map((n) =>
          n ? n + L(" 分钟", " min") : L("关闭离线演化", "Off"),
        ),
        rates.indexOf(a.minutes),
      ) +
      (s.role
        ? lifeSelect(
            "policy",
            L("我的离线策略", "My offline priority"),
            [L("遵循原有目标", "Use my usual goal"), ...traitsUI().goal[1]],
            a.goal + 1,
          ) +
          "<p>" +
          L(
            "优先执行已保存的单日日程，再按离线目标自主生活。返回后恢复原目标。手动交易账户不会自动下单。",
            "Saved plans come first. This priority applies only while away. Manual accounts place no automatic orders.",
          ) +
          "</p>"
        : "") +
      "<p>" +
      L(
        "一次最多补算 1,008 天，超出部分略过。补算前自动存档。读档或运行实验后默认关闭，请按需重新开启。",
        "Up to 1,008 days per return. Excess time is skipped. A backup is created first. Loading a save or running an experiment turns offline progress off.",
      ) +
      "</p>" +
      (data.clockOK
        ? btn("away-save", L("保存设置", "Save settings"), 0, "enterMarket")
        : "<p>" +
          L(
            "浏览器存储不可用，离线演化已停用。",
            "Storage unavailable. Offline progress disabled.",
          ) +
          "</p>") +
      "</div>",
  );
}
function awayReport(offset = 0) {
  const r = data.report,
    p = r.person;
  const signed = (v, fmt = String) => (v > 0 ? "+" : "") + fmt(v);
  const from = r.start + 1,
    to = r.start + r.days;
  const mins = Math.floor(r.ms / 60000);
  const hours = Math.floor(mins / 60);
  const time =
    (hours ? hours + L(" 小时 ", " hr ") : "") +
    (mins % 60) +
    L(" 分钟", " min");
  const today = r.daily.slice(offset, offset + 7);
  show(
    L(
      "欢迎回来，" + (p ? s.people[playerId()].name : "河湾市观察员"),
      "Welcome back" + (p ? ", " + s.people[playerId()].name : ""),
    ),
    '<div class="notice">' +
      L("本次离开 ", "Away for ") +
      time +
      " · " +
      L("补算 ", "Simulated ") +
      r.days +
      L(" 天", " days") +
      " · D" +
      from +
      " – D" +
      to +
      (r.capped
        ? "<br>" +
          L(
            "已达上限，额外时间已跳过。",
            "Limit reached. Additional time skipped.",
          )
        : "") +
      "</div>" +
      (p
        ? group(
            L("我的生活", "My life"),
            row(
              L("出勤 / 休息", "Work / rest"),
              p.work + " / " + (r.days - p.work),
            ) +
              row(
                L("工资 / 消费", "Wages / spending"),
                money(p.income) + " / " + money(p.spend),
              ) +
              row(
                L("股票买卖净现金流", "Net trading cash flow"),
                signed(p.cash - p.income + p.spend, money),
              ) +
              row(L("现金变化", "Cash change"), signed(p.cash, money)) +
              row(
                L("股票盈亏（含浮动）", "Stock P&L incl. unrealized"),
                signed(p.pnl, money),
              ) +
              row(
                L("成交 / 拜访次数", "Fills / visits"),
                p.fills + " / " + p.visits,
              ) +
              row(
                L("技能 / 心情变化", "Skill / mood change"),
                signed(p.skill) + " / " + signed(p.mood),
              ),
            chip(
              r.goal < 0
                ? L("原有目标", "Usual goal")
                : traitsUI().goal[1][r.goal],
            ),
          )
        : "") +
      group(
        L("城市变化", "Across Riverbend"),
        row(
          L("工资总额 / 消费总额", "Total wages / spending"),
          money(r.wages) + " / " + money(r.spend),
        ) +
          row(
            L("停运 / 供餐不足天数", "Shutdown / shortage days"),
            r.halted + " / " + r.short,
          ) +
          (r.missed == null
            ? ""
            : row(
                L("缺餐 / 减薪人次", "Missed meals / pay cuts"),
                r.missed + " / " + r.cuts,
              )) +
          row(L("居民拜访", "Resident visits"), r.visits) +
          codes
            .map((code, j) =>
              row(code, px(r.prices[j]) + " → " + px(r.endPrices[j])),
            )
            .join("") +
          r.news
            .map((n) => "<p>D" + n.day + " · " + displayText(n.title) + "</p>")
            .join(""),
      ) +
      group(
        L("城市日报", "Daily city log"),
        "<table><tr>" +
          L(
            "<th>日期</th><th>出勤</th><th>心情</th><th>库存</th><th>拜访</th>",
            "<th>Day</th><th>Work</th><th>Mood</th><th>Stock</th><th>Visits</th>",
          ) +
          "</tr>" +
          today
            .map(
              (line) =>
                "<tr>" +
                line.map((x) => "<td>" + x + "</td>").join("") +
                "</tr>",
            )
            .join("") +
          '</table><div class="space">' +
          (offset + 7 < r.days
            ? btn("away-report", L("更早", "Earlier"), offset + 7, "link")
            : "") +
          (offset
            ? btn("away-report", L("较新", "Later"), offset - 7, "link")
            : "") +
          "</div>",
      ) +
      "<p>" +
      L(
        "离线前的世界已保存，可从世界菜单读取。",
        "Load the pre-offline backup from the world menu.",
      ) +
      " #" +
      r.backup +
      "</p>" +
      btn("close", L("继续生活", "Continue"), 0, "enterMarket") +
      btn("away", L("离线设置", "Offline settings"), 0, "lifeAlt"),
  );
  if (offset) dialog.querySelector("table").scrollIntoView({ block: "center" });
}
