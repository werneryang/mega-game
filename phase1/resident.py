"""Player ownership and daily choices, stored inside each simulation branch."""

import re

from exchange import RESERVE


def player(s):
    return s.get("role", {}).get("id", 0)


def number(v, lo, hi):
    if type(v) is not int or not lo <= v <= hi:
        raise ValueError("请检查角色设定")
    return v


def join(s, m):
    if s.get("role") or s["live"]:
        raise ValueError("当前世界无法重新入住")
    i = number(m.get("id"), 0, len(s["people"]) - 1)
    p = s["people"][i]
    role = {"id": i, "since": s["day"], "log": [], "plan": None}
    custom = m.get("custom")
    if custom is not None:
        if not isinstance(custom, dict):
            raise ValueError("请检查角色设定")
        name = custom.get("name")
        if not isinstance(name, str) or not re.fullmatch(
            r"[A-Za-z0-9一-鿿][A-Za-z0-9一-鿿 ·-]{0,15}", name
        ):
            raise ValueError("请检查角色姓名")
        role["look"] = {
            k: number(custom.get(k), 0, 3) for k in ("hair", "skin", "shirt")
        }
        if s["exchange"]:
            s["exchange"]["priorStyle"] = p["style"]
        p.update(
            name=name,
            home=number(custom.get("home"), 0, 6),
            style=number(custom.get("style"), 0, 3),
            risk=number(custom.get("risk"), 30, 100),
        )
    s["role"] = role
    if i != 0:
        shares = p["shares"].copy()
        value = sum(q * price for q, price in zip(shares, s["prices"]))
        s["investor"] = {
            "manual": False,
            "basis": value,
            "gain": 0,
            "since": s["day"],
            "history": [],
        }
        if report := s["exchange"]:
            cash = s["cash"][i]
            report["manualOwner"] = 0
            report.update(
                gain=0,
                account={
                    "cash": cash,
                    "free": max(0, cash - RESERVE),
                    "frozen": 0,
                    "shares": shares,
                    "available": shares.copy(),
                    "value": value,
                    "pnl": 0,
                },
            )


def plan(s, m):
    if not s.get("role") or s["live"] or "plan" not in m:
        raise ValueError("请检查日程")
    choice = m["plan"]
    if choice is not None:
        if not isinstance(choice, dict) or any(
            type(choice.get(k)) is not bool for k in ("work", "food", "service")
        ):
            raise ValueError("请检查日程")
        friend = number(choice.get("visit"), -1, len(s["people"]) - 1)
        if friend == player(s):
            raise ValueError("请检查日程")
        choice = {k: choice[k] for k in ("work", "food", "service", "visit")}
    s["role"]["plan"] = choice


def visit(s):
    choice = s.get("role", {}).get("plan")
    if choice and choice["visit"] >= 0:
        a, b = s["people"][player(s)], s["people"][choice["visit"]]
        a["friend"] = choice["visit"]
        if s["signalDay"] and s["signalDay"] in (a["aware"], b["aware"]):
            for person in (a, b):
                person.update(aware=s["signalDay"], news=s["bulletin"])


def finish_day(s):
    if role := s.get("role"):
        i = player(s)
        p = s["people"][i]
        role["log"].insert(
            0,
            {
                "day": s["day"],
                "plan": role["plan"],
                "routine": p["mind"]["memory"][0] if "mind" in p else None,
                "income": p["income"],
                "spend": p["spend"],
                "cash": s["cash"][i],
                "fills": len(s["investor"]["history"][0]["fills"]),
                "news": p["news"] if p["aware"] == s["day"] else "",
            },
        )
        del role["log"][14:]
        role["plan"] = None
