"""Exercise the real kernel, manual orders, durable sessions and legacy saves."""

from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

from app import Universe
from exchange import STOCKS, execute
from sim import advance, create, sha


def priority():
    world = create()
    world["day"] = 1

    def pay(a, b, amount, symbol):
        assert symbol == STOCKS[0]
        world["cash"][a] -= amount
        world["cash"][b] += amount

    # Earlier but worse price, two equal offers, then a bid sweeping all three.
    plan = [
        (0, 1, 0, False, 4205, 3),
        (1, 2, 0, False, 4200, 1),
        (2, 3, 0, False, 4200, 2),
        (3, 4, 0, True, 4210, 4),
    ]
    assert execute(world, plan, pay) == [4, 0]
    x = world["exchange"]
    assert [f[2] for f in x["fills"]] == [2, 3, 1]
    assert [f[4] for f in x["fills"]] == [4200, 4200, 4205]
    assert x["quotes"][0]["last"] == 4205 and x["quotes"][0]["amount"] == 16805
    assert x["quotes"][1]["last"] == 2850 and x["quotes"][1]["volume"] == 0
    assert x["orders"][0]["state"] == "已过期" and x["orders"][0]["filled"] == 1
    assert sum(world["cash"]) == world["supply"]
    print(
        "PASS price/time priority, multi-level fills, last print, expiration and no-trade close"
    )


def manual(path):
    u = Universe(path)

    def send(op, **data):
        return u.dispatch({"op": op, "revision": sha(u.world), **data})

    def reject(op, **data):
        state = sha(u.world)
        try:
            send(op, **data)
        except ValueError:
            assert sha(u.world) == state
        else:
            raise AssertionError((op, data))

    def view():
        return u.world["live"]["report"]

    def mine():
        return [o for o in view()["orders"] if o["who"] == 0]

    before = deepcopy(u.world)
    send("open")
    assert u.world["day"] == 30 and view()["minute"] == 630
    assert not mine()
    assert all(o["time"] < 630 * 60 for o in view()["orders"])
    initial = view()["account"]
    quote = view()["quotes"][0]
    low, high = quote["band"]
    buy = {"j": 0, "qty": 2, "buy": True, "limit": low}
    for key, val in [
        ("j", -1),
        ("j", 2),
        ("qty", 0),
        ("qty", 1.2),
        ("qty", True),
        ("qty", 2000),
        ("limit", low - 1),
        ("limit", high + 1),
        ("buy", "sell"),
    ]:
        reject("order", **{**buy, key: val})
    reject("step", days=1)
    reject("experiment", duration=7)
    reject("play", rate=1)
    rev = sha(u.world)
    send("order", **buy)
    reject("order", **buy, revision=rev)
    assert view()["account"]["frozen"] == 2 * low
    assert view()["account"]["free"] == initial["free"] - 2 * low
    other = view()["quotes"][1]["band"][0]
    reject("order", j=1, qty=initial["free"] // other, limit=other, buy=True)
    reject("order", j=0, qty=1, buy=False, limit=low)
    reject("cancel", id=next(o["id"] for o in view()["orders"] if o["who"]))
    oid = mine()[0]["id"]
    send("cancel", id=oid)
    reject("cancel", id=oid)
    assert view()["account"] == initial and mine()[0]["state"] == "已撤单"

    # Hit just the best bid, with one extra share to cancel.
    price, qty = quote["bids"][0]
    send("order", j=0, qty=qty + 1, buy=False, limit=price)
    order = mine()[-1]
    assert order["state"] == "部分成交" and order["left"] == 1
    assert view()["account"]["cash"] == initial["cash"] + price * qty
    assert view()["account"]["available"][0] == initial["shares"][0] - qty - 1
    reject("order", j=0, buy=False, limit=high, qty=initial["shares"][0] - qty)
    send("cancel", id=order["id"])
    assert view()["account"]["available"][0] == initial["shares"][0] - qty
    send("order", j=0, buy=True, limit=high, qty=1)
    send("hour")
    assert mine()[-1]["filled"] == 1
    send("order", j=1, buy=True, limit=other, qty=1)
    saved = send("save")["saves"][0]
    assert saved["day"] == 31 and "11:30" in saved["name"]
    checkpoint = deepcopy(u.world)
    u.db.close()
    u = Universe(path)
    assert u.world == checkpoint
    send("close")
    closed = deepcopy(u.world)
    report = closed["exchange"]
    account = report["account"]
    assert report["minute"] == 960 and closed["day"] == 31
    assert account["frozen"] == 0 and account["available"] == account["shares"]
    assert closed["investor"]["history"][0]["orders"][-1]["state"] == "已过期"
    # Independent reconstruction of positions, mark-to-market P&L and cash.
    cash = before["cash"].copy()
    shares = [p["shares"].copy() for p in before["people"]]
    for a, b, n, _ in closed["journal"]:
        cash[a] -= n
        cash[b] += n
    assert cash == closed["cash"]
    net = 0
    for j, b, a, n, v, *_ in report["fills"]:
        shares[b][j] += n
        shares[a][j] -= n
        net += ((a == 0) - (b == 0)) * n * v
    assert shares == [p["shares"] for p in closed["people"]]
    assert account["pnl"] == net + account["value"] - before["investor"]["basis"]
    assert closed["investor"]["gain"] == before["investor"]["gain"] + account["pnl"]
    assert sum(cash) == before["supply"] and min(cash) >= 0
    send("load", id=saved["id"])
    assert u.world == checkpoint
    for _ in range(4):
        send("hour")
    assert view()["minute"] == 930
    send("hour")
    assert u.world == closed
    send("step", days=1)
    assert not u.world["investor"]["history"][0]["orders"]
    send("release")
    assert not u.world["investor"]["manual"]
    print(
        "PASS validation, stale request, reservations, self-trade guard, partial cancel, settlement, P&L, restart and hourly replay"
    )
    legacy = deepcopy(before)
    for k in ("live", "investor", "exchange"):
        legacy.pop(k)
    for row in legacy["tape"]:
        row.pop("ohlc")
    legacy["rule"] = 1
    with u.db:
        key = u.record("旧存档", legacy)
    send("load", id=key)
    assert u.world["cash"] == legacy["cash"] and u.world["people"] == legacy["people"]
    assert not u.world["exchange"] and u.world["investor"]["since"] == 30
    send("open")
    send("close")
    assert u.world["day"] == 31
    send("fresh")
    assert u.world == before
    u.db.close()
    print("PASS legacy account migration and new world")
    # User actions on a paused market must match doing nothing in manual mode.
    before["investor"]["manual"] = True
    direct = advance(deepcopy(before), 1)
    paused = advance(deepcopy(before), 1, {"minute": 960, "commands": []})
    assert direct == paused


if __name__ == "__main__":
    priority()
    with TemporaryDirectory() as tmp:
        manual(Path(tmp) / "trade.sqlite")
