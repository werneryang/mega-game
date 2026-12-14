"""Regression checks for a non-default resident in the native simulation."""

from app import Universe
from sim import sha


def main():
    u = Universe(":memory:")
    baseline = u.world

    def send(op, **data):
        return u.dispatch({"op": op, "revision": sha(u.world), **data})

    def reject(op, **data):
        before = sha(u.world)
        try:
            send(op, **data)
        except ValueError:
            assert sha(u.world) == before
        else:
            raise AssertionError(op)

    custom = {
        "name": "小河",
        "home": 5,
        "style": 1,
        "risk": 65,
        "skin": 1,
        "hair": 0,
        "shirt": 3,
    }
    reject("join", id=1, custom={**custom, "name": "<bad>"})
    reject("join", id=1, revision="old")
    moved = send("join", id=1, custom=custom)
    backup = moved["saves"][0]["id"]
    assert u.read(backup)[1] == baseline
    assert u.world["people"][1]["name"] == "小河"
    assert u.world["cash"] == baseline["cash"]
    assert u.world["exchange"]["account"]["cash"] == u.world["cash"][1]
    reject("join", id=3)
    choice = {"work": False, "food": False, "service": True, "visit": 2}
    reject("plan", plan={**choice, "visit": 1})
    send("plan", plan=choice)
    send("open")
    reject("plan", plan=None)
    report = u.world["live"]["report"]
    assert report["account"]["cash"] == baseline["cash"][1] - 950
    assert not u.world["role"]["log"]
    price = report["quotes"][0]["band"][1]
    send("order", j=0, buy=True, qty=1, limit=price)
    send("close")
    s = u.world
    assert s["role"]["plan"] is None
    assert s["role"]["log"][0]["plan"] == choice
    assert s["people"][1]["friend"] == 2 and s["people"][1]["spend"] == 950
    assert s["firms"][1]["payroll"] == 19 * 2100 and s["tape"][-1]["sold"] == 99
    assert s["investor"]["history"][0]["orders"][0]["who"] == 1
    assert s["people"][1]["shares"][0] == baseline["people"][1]["shares"][0] + 1
    assert s["role"]["log"][0]["fills"] == 1
    send("step", days=1)
    assert u.world["people"][1]["income"] == 2100
    send("load", id=backup)
    assert u.world == baseline
    send("join", id=99)
    send("plan", plan=choice)
    send("intervene", duration=7)
    assert u.world["people"][99]["news"] == "粮运线临时停运"
    assert u.world["role"]["log"][0]["news"] == "粮运线临时停运"
    print(
        "PASS resident ledger, manual fills, daily choices, move-in backup and news sharing"
    )


if __name__ == "__main__":
    main()
