"""Daily society and securities clearing. Prices and money are integer cents."""

import hashlib
import json
import random
from copy import deepcopy

from exchange import CLOSE, RESERVE, STOCKS, band, execute
from freight import generate
from resident import finish_day, player, visit
from society import decide, learn, socialize, wants

FIRMS = ["青禾农场", "远桥运输", "晨谷食品", "街角商店", "南岸工坊"]
ISSUER = [2, 1]
START = [4200, 2850]
STYLE = ["基本面", "趋势", "消息", "逆向"]
WAGE = [2850, 2100, 3250, 3600, 2900]
TOWNS = ["北岭", "青石镇", "云港", "南岸", "新桥", "河湾", "东林"]
CAPITAL = 2000
N = 100
BANK = 105
RULE = 2


def sha(obj):
    return hashlib.sha256(
        json.dumps(obj, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()


def create(seed=42):
    rng = random.Random(seed)
    trace = generate([], 400)
    people = []
    for i in range(N):
        name = (
            "林沈陈周许叶江韩罗徐"[i // 10]
            + [
                "小满",
                "清扬",
                "知夏",
                "珊",
                "安宁",
                "柏川",
                "向南",
                "悠",
                "星野",
                "子涵",
            ][i % 10]
        )
        people.append(
            {
                "name": name,
                "job": i % 5,
                "home": rng.randrange(7),
                "style": i % 4,
                "risk": rng.randrange(30, 100),
                "friend": (i + 7) % N,
                "shares": [20, 20],
                "income": WAGE[i % 5],
                "spend": 0,
                "aware": 0,
                "reason": ["", ""],
                "news": "",
            }
        )
    s = {
        "rule": RULE,
        "day": 0,
        "seed": seed,
        "stops": [],
        "towns": trace["towns"],
        "people": people,
        "cash": [rng.randint(180000, 440000) for _ in people]
        + [4800000] * 5
        + [25000000],
        "debt": [0] * 5,
        "interest": [0] * 5,
        "grain": 1200,
        "prices": START.copy(),
        "tape": [],
        "news": [],
        "journal": [],
        "trades": [],
        "firms": [],
        "signal": 0,
        "signalDay": 0,
        "bulletin": "",
        "route": trace["rows"][0],
        "traceHash": sha(trace["rows"][:1]),
    }
    # The mill finances opening stock with a bank loan, recorded on both sides.
    s["cash"][102] += 1200000
    s["cash"][BANK] -= 1200000
    s["debt"][2] = 1200000
    s["supply"] = sum(s["cash"])
    return upgrade(s)


def upgrade(s):
    """Use existing holdings at the prior close. Never mint shares or cash."""
    if "investor" not in s:
        value = sum(a * b for a, b in zip(s["people"][0]["shares"], s["prices"]))
        s.update(
            rule=RULE,
            investor={
                "manual": False,
                "basis": value,
                "gain": 0,
                "since": s["day"],
                "history": [],
            },
            exchange=None,
            live=None,
        )
    return s


def market(s, rng, pay, session):
    plan = []
    budget = [v - RESERVE for v in s["cash"][:N]]
    for j, symbol in enumerate(STOCKS):
        close = s["prices"][j]
        hist = s["tape"][-10:]
        past = hist[0]["price"][j] if hist else close
        f = ISSUER[j]
        earnings = sum(v["profits"][f] for v in hist) / max(1, len(hist))
        fair = round(START[j] * (1 + max(-0.45, min(0.30, earnings / 95000))))
        order = list(range(N))
        rng.shuffle(order)
        for rank, i in enumerate(order):
            p = s["people"][i]
            knows = p["aware"] == s["signalDay"] and s["signalDay"] > 0
            news = (
                s["signal"] * max(0, 1 - (s["day"] - s["signalDay"]) / 20)
                if knows
                else 0
            )
            # Belief affects reservation prices, never the actual clearing price.
            info = round(START[j] * news * (0.08 if j == 0 else 0.15))
            bias = [
                (fair - close) * 0.32,
                (close - past) * 0.28 + info * 0.20,
                (fair - close) * 0.10 + info,
                (past - close) * 0.28 + (fair - close) * 0.14,
            ][p["style"]]
            jitter = rng.gauss(0, max(8, close * 0.022))
            draw = rng.random()
            qty = rng.randint(1, 3)
            if i == player(s) and s["investor"]["manual"]:
                continue
            if draw > p.get("mind", {}).get("activity", p["risk"]) / 220:
                p["reason"][j] = "观望"
                continue
            valuation = bias + jitter + (20 - p["shares"][j]) * 1.5
            buy = valuation > 0
            # Passive orders as well as crossing orders provide liquidity.
            limit = max(
                100,
                round(close + valuation * 0.45 + (-1 if buy else 1) * close * 0.009),
            )
            low, high = band(close)
            limit = min(high, max(limit, low))
            qty = min(qty, budget[i] // limit if buy else p["shares"][j])
            if qty <= 0:
                p["reason"][j] = "保留生活费" if buy else "无可售持仓"
                continue
            p["reason"][j] = (
                "买入" if buy else "卖出"
            ) + f" {qty} 股 · 限价 {limit / 100:.2f}"
            if buy:
                budget[i] -= limit * qty
            plan.append((rank, i, j, buy, limit, qty))
    return execute(s, plan, pay, session)


def step(s, row, session=None):
    day = s["day"] = s["day"] + 1
    people = s["people"]
    cash = s["cash"]
    s["journal"] = []
    s["route"] = row
    halted = any(a <= day < b for a, b in s["stops"])

    def pay(a, b, amt, why):
        assert type(amt) is int and 0 <= amt <= cash[a] and a != b
        if amt:
            cash[a] -= amt
            cash[b] += amt
            s["journal"].append([a, b, amt, why])

    def credit(f, cost):
        need = max(0, cost - cash[100 + f])
        if need:
            loan = min(max(need, 300000), cash[BANK], max(0, 5000000 - s["debt"][f]))
            pay(BANK, 100 + f, loan, "授信")
            s["debt"][f] += loan

    def publish(title, text, signal=None):
        s["news"].insert(0, {"day": day, "title": title, "text": text})
        s["news"] = s["news"][:40]
        if signal is not None:
            s.update(signal=signal, signalDay=day, bulletin=title)

    if day == 1:
        publish("河湾晨报开刊", "农场至食品厂的 3 辆货车已开始运输。")
    if halted and not (s["tape"] and s["tape"][-1]["halted"]):
        publish("粮运线临时停运", "车队暂停发车，工厂将消耗现有库存。", -1)
    if not halted and s["tape"] and s["tape"][-1]["halted"]:
        publish("粮运线恢复通行", "车队恢复运行，实际到货仍需时间。", 1)
    q = row[1]
    # Every tonne accepted by the external economy yields 50 portions.
    credit(2, q * 52000)
    accepted = min(q, cash[102] // 52000)
    pay(102, 100, accepted * 30000, "购粮")
    pay(102, 101, accepted * 22000, "运费")
    s["grain"] += accepted * 50
    if q:
        publish(
            f"食品厂收到 {q} 吨粮食",
            f"晨谷采购 {accepted} 吨，可加工 {accepted * 50} 份食品。",
        )
    credit(3, 175000)
    meals = min(s["grain"], 100, cash[103] // 1750)
    s["grain"] -= meals
    pay(103, 102, meals * 1750, "批发")
    if meals < 100 and (not s["tape"] or s["tape"][-1]["meals"] == 100):
        publish("晨谷食品缩班", f"今日供应 {meals} 份，工人按出勤领取工资。", -1)
    if meals == 100 and s["tape"] and s["tape"][-1]["meals"] < 100 and not halted:
        publish("食品供应恢复", "食品厂重新排满生产班次。", 1)
    loads = [
        65 if halted else 100,
        30 if halted else 100,
        25 + 75 * meals // 100,
        40 + 60 * meals // 100,
        100,
    ]
    actor = player(s)
    choice = s.get("role", {}).get("plan")
    leave = actor if choice and not choice["work"] else -1
    choices = decide(s)
    wages = []
    for f, work in enumerate(loads):
        unit = WAGE[f] * work // 100
        staff = 19 if leave >= 0 and people[leave]["job"] == f else 20
        if choices:
            staff = sum(choices[i]["work"] for i in range(f, N, 5))
        credit(f, staff * unit)
        unit = min(unit, cash[100 + f] // max(1, staff))
        wages.append(unit * staff)
        for i in range(f, N, 5):
            amount = unit if (choices[i]["work"] if choices else i != leave) else 0
            pay(100 + f, i, amount, "工资")
            people[i]["income"] = amount
    rng = random.Random(s["seed"] * 1000000 + day)
    order = list(range(N))
    rng.shuffle(order)
    aware = {i for i, p in enumerate(people) if p["aware"] == s["signalDay"]}
    sold = services = 0
    for i in order:
        p = people[i]
        p["spend"] = 0
        if s["signalDay"] and (
            p["style"] == 2 or p["friend"] in aware or day - s["signalDay"] >= i % 5
        ):
            p.update(aware=s["signalDay"], news=s["bulletin"])
        personal = choice if i == actor else None
        if sold < meals and cash[i] >= 2500 and (not personal or personal["food"]):
            pay(i, 103, 2500, "食品")
            p["spend"] = 2500
            sold += 1
        wealth = cash[i] + sum(v * a for v, a in zip(s["prices"], p["shares"]))
        appetite = 0.14 + 0.49 * p["income"] / 3250 + 0.17 * (wealth - 300000) / 200000
        draw = rng.random()
        service = draw < appetite * (1 if p["spend"] else 0.45) and cash[i] > 65000
        if personal:
            service = personal["service"] and cash[i] >= 950
        elif choices:
            service = wants(p["mind"], choices[i], draw, cash[i])
        if service:
            pay(i, 104, 950, "服务")
            p["spend"] += 950
            services += 1
    if choices:
        socialize(s, choices)
    else:
        visit(s)
    # The retailer discards unsold food at close.
    for f, debt in enumerate(s["debt"]):
        charge = min(cash[100 + f], debt // 3000)
        pay(100 + f, BANK, charge, "利息")
        s["interest"][f] += charge
        repayment = (
            min(debt, max(0, cash[100 + f] - 800000), 200000) if day % 30 == 0 else 0
        )
        pay(100 + f, BANK, repayment, "还本")
        s["debt"][f] -= repayment
    flows = [r for r in s["journal"] if r[3] not in ("授信", "还本")]
    profits = []
    s["firms"] = []
    for f in range(5):
        rev = sum(r[2] for r in flows if r[1] == 100 + f)
        expense = sum(r[2] for r in flows if r[0] == 100 + f)
        if f == 2:
            expense += (meals - accepted * 50) * 1040
        profits.append(rev - expense)
        s["firms"].append(
            {
                "name": FIRMS[f],
                "rev": rev,
                "profit": rev - expense,
                "payroll": wages[f],
                "cash": cash[100 + f],
                "debt": s["debt"][f],
                "work": loads[f],
            }
        )
    s["tape"].append(
        {
            "day": day,
            "halted": halted,
            "received": q,
            "accepted": accepted,
            "meals": meals,
            "sold": sold,
            "grain": s["grain"],
            "profits": profits,
            "wages": sum(wages),
            "spend": sold * 2500 + services * 950,
            "reach": sum(
                p["aware"] == s["signalDay"] and p["aware"] > 0 for p in people
            ),
            "price": s["prices"].copy(),
        }
    )
    volume = market(
        s, random.Random(900000000 + day + s["seed"] * 1000000), pay, session
    )
    s["tape"][-1].update(price=s["prices"].copy(), volume=volume)
    report = s["exchange"]
    s["tape"][-1]["ohlc"] = [
        [q[k] for k in ("open", "high", "low", "last", "amount")]
        for q in report["quotes"]
    ]
    if report["minute"] == CLOSE:
        investor = s["investor"]
        investor["history"].insert(
            0,
            {
                "day": day,
                "manual": investor["manual"],
                "pnl": report["account"]["pnl"],
                "orders": [o for o in report["orders"] if o["who"] == player(s)],
                "fills": [x for x in report["fills"] if player(s) in x[1:3]],
            },
        )
        del investor["history"][30:]
        if choices:
            learn(s, choices)
        finish_day(s)
    if day % 7 == 0:
        publish(
            "交易所周报",
            f"晨谷食品 {s['prices'][0] / 100:.2f}，远桥运输 {s['prices'][1] / 100:.2f}。今日成交 {sum(volume)} 股。",
        )
    assert min(cash) >= 0 and sum(cash) == s["supply"]
    assert all(sum(p["shares"][j] for p in people) == CAPITAL for j in range(2))


def advance(s, n, session=None):
    if s["live"]:
        raise ValueError("请先在交易所完成收盘")
    end = s["day"] + n
    trace = generate(s["stops"], ((end + 399) // 400) * 400)
    rows = trace["rows"]
    if sha(rows[: s["day"] + 1]) != s["traceHash"]:
        raise ValueError("货运历史与存档不一致")
    while s["day"] < end:
        step(s, rows[s["day"] + 1], session)
    s["traceHash"] = sha(rows[: end + 1])
    return s


def totals(s, start):
    series = s["tape"][start:]
    d = {
        k: sum(r[k] for r in series)
        for k in ("received", "accepted", "sold", "wages", "spend")
    }
    d["profits"] = [sum(r["profits"][i] for r in series) for i in range(5)]
    d["price"] = s["prices"]
    d["emptyDays"] = sum(r["grain"] == 0 for r in series)
    d["volume"] = [sum(r["volume"][i] for r in series) for i in range(2)]
    return d


def trading(s, m):
    """Replay today's instructions against a copy of yesterday's settled state."""
    op = m["op"]
    live = s["live"]
    if not live:
        if op == "release" and s["investor"]["manual"]:
            s["investor"]["manual"] = False
            return s
        if op != "open":
            raise ValueError("请先开盘")
        s["investor"]["manual"] = True
        minute, commands = 630, []
    else:
        minute, commands = live["minute"], live["commands"].copy()
        report = live["report"]
        mine = [o for o in report["orders"] if o["who"] == player(s) and o["left"]]
        account = report["account"]
        if op == "order":
            j, qty, limit, buy = (m[k] for k in ("j", "qty", "limit", "buy"))
            if (
                any(type(v) is not int for v in (j, qty, limit))
                or type(buy) is not bool
                or j not in (0, 1)
                or not 1 <= qty <= CAPITAL
                or not 1 <= limit <= 10000000
            ):
                raise ValueError("请检查证券、方向、价格和整股数量")
            low, high = band(s["prices"][j])
            if not low <= limit <= high:
                raise ValueError("限价超出前收盘价上下 10% 的范围")
            if sum("cancel" not in c for c in commands) >= 100:
                raise ValueError("当日最多 100 笔手动委托")
            if buy and qty * limit > account["free"]:
                raise ValueError("可用现金不足，已扣除挂单冻结和生活费")
            if not buy and qty > account["available"][j]:
                raise ValueError("可卖股数不足")
            if any(
                o["j"] == j
                and o["buy"] != buy
                and (limit >= o["limit"] if buy else limit <= o["limit"])
                for o in mine
            ):
                raise ValueError("可能与自己的挂单成交，请先撤单")
            commands.append(
                {
                    "id": (s["day"] + 1) * 1000 + 300 + len(commands),
                    "minute": minute,
                    "j": j,
                    "qty": qty,
                    "limit": limit,
                    "buy": buy,
                }
            )
        elif op == "cancel":
            if type(m["id"]) is not int or not any(o["id"] == m["id"] for o in mine):
                raise ValueError("该委托不可撤销")
            commands.append({"minute": minute, "cancel": m["id"]})
        elif op == "hour":
            minute = min(CLOSE, minute + 60)
        elif op == "close":
            minute = CLOSE
        else:
            raise ValueError("交易时段已经开启")
    session = {"minute": minute, "commands": commands}
    s["live"] = None
    trial = advance(deepcopy(s), 1, session)
    report = trial["exchange"]
    if live:
        past = live["report"]["fills"]
        if report["fills"][: len(past)] != past:
            raise ValueError("成交记录与盘中存档不一致")
    if minute == CLOSE:
        trial["investor"]["history"][0]["commands"] = commands
        return trial
    s["live"] = dict(**session, report=report)
    return s
