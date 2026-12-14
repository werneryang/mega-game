"""Decisions at dawn, simultaneous visits, then learning from settled outcomes."""

from resident import number, player

TRAITS = {
    "age": (18, 85),
    "drive": (0, 2),
    "social": (0, 2),
    "thrift": (0, 2),
    "goal": (0, 3),
    "talent": (0, 2),
}


def initialize(s):
    if s.get("live") or "mind" in s["people"][0]:
        return s
    for i, p in enumerate(s["people"]):
        x = (i + 1) * 7919 + s["seed"]

        def draw(n):
            nonlocal x
            x = x * 48271 % 2147483647
            return x % n

        p["mind"] = {
            "age": 18 + draw(63),
            "drive": draw(3),
            "social": draw(3),
            "thrift": draw(3),
            "goal": draw(4),
            "talent": draw(3),
            "energy": 50 + draw(51),
            "mood": 55 + draw(31),
            "lonely": draw(45),
            "skill": draw(31),
            "stress": 0,
            "trust": 0,
            "visits": 0,
            "days": 0,
            "memory": [],
        }
    return s


def customize(p, c):
    if "mind" in p:
        m = p["mind"]
        m.update(days=0, memory=[], visits=0)
        for k, (lo, hi) in TRAITS.items():
            m[k] = number(c.get(k, m[k]), lo, hi)


def decide(s):
    if "mind" not in s["people"][0]:
        return None
    choices = []
    for i, p in enumerate(s["people"]):
        m = p["mind"]
        age = m["age"] + m["days"] // 365
        low = s["cash"][i] < 60000 + 30000 * m["thrift"] + 30000 * (m["goal"] == 0)
        focus = (
            4
            if m["energy"] < 15
            else 0
            if low or m["stress"] >= 6
            else 2
            if m["lonely"] > 75
            else m["goal"]
        )
        work = m["energy"] > max(
            3, 22 - 6 * m["drive"] + 10 * (focus in (3, 4)) - 10 * (focus in (0, 1))
        )
        visit = -1
        if m["lonely"] >= 55 - 10 * m["social"] - 15 * (focus == 2):
            visit = p["friend"]
            if (m["visits"] + i) % max(2, 6 - m["social"] - int(focus == 2)) == 0:
                visit = (i + 1 + (s["day"] * 17 + i * 13) % 99) % 100
        c = {"work": work, "food": True, "visit": visit, "service": False}
        manual = s.get("role", {}).get("plan") if i == player(s) else None
        if manual:
            c = manual.copy()
        c.update(focus=5 if manual else focus, manual=bool(manual), age=age)
        choices.append(c)
        m["activity"] = max(
            10,
            min(
                110,
                p["risk"]
                + (m["mood"] - 65) // 3
                - 3 * m["stress"]
                - 8 * m["thrift"]
                + 8,
            ),
        )
    return choices


def wants(m, c, draw, cash):
    score = (
        46
        - 17 * m["thrift"]
        + max(0, 75 - m["mood"])
        + 23 * (c["focus"] == 3)
        - 24 * (c["focus"] == 0)
        - 2 * m["stress"]
    )
    return cash > 50000 + 20000 * m["thrift"] and draw * 100 < score


def socialize(s, choices):
    informed = [p["aware"] == s["signalDay"] for p in s["people"]]
    for i, c in enumerate(choices):
        j = c["visit"]
        if j < 0:
            continue
        a, b = s["people"][i], s["people"][j]
        m = a["mind"]
        m["trust"] = min(100, m["trust"] + 15) if a["friend"] == j else 10
        a["friend"] = j
        m["visits"] += 1
        choices[j]["guest"] = True
        if s["signalDay"] and (informed[i] or informed[j]):
            for p in (a, b):
                p.update(aware=s["signalDay"], news=s["bulletin"])


def learn(s, choices):
    def bound(v):
        return max(0, min(100, v))

    for i, c in enumerate(choices):
        p = s["people"][i]
        m = p["mind"]
        ate = p["spend"] >= 2500
        fun = p["spend"] % 2500 == 950
        met = c["visit"] >= 0 or c.get("guest", False)
        m["days"] += 1
        if c["work"]:
            m["energy"] -= 7 + c["age"] // 25 - m["skill"] // 35
            m["skill"] = min(
                100,
                m["skill"]
                + int(m["days"] % (10 - m["talent"] * 2 - 3 * (c["focus"] == 1)) == 0),
            )
        else:
            m["energy"] += 42
        m["energy"] = bound(m["energy"] + (3 if ate else -7) + (2 if fun else 0))
        m["lonely"] = bound(
            m["lonely"] + 5 + 2 * m["social"] - (32 + m["trust"] // 10 if met else 0)
        )
        m["stress"] = min(
            10, max(0, m["stress"] + (2 if p["income"] < p["spend"] else -1))
        )
        target = (
            50
            + m["energy"] // 4
            + 14 * fun
            + 12 * met
            - 15 * (not ate)
            - m["lonely"] // 4
            - 2 * m["stress"]
        )
        m["mood"] = bound((3 * m["mood"] + target + 2) // 4)
        m["memory"].insert(
            0,
            [
                s["day"],
                c["focus"],
                int(c["work"]),
                int(ate),
                int(fun),
                c["visit"],
                p["income"] - p["spend"],
            ],
        )
        del m["memory"][7:]
    s["tape"][-1]["society"] = {
        "working": sum(c["work"] for c in choices),
        "visits": sum(c["visit"] >= 0 for c in choices),
        "mood": sum(p["mind"]["mood"] for p in s["people"]) // 100,
    }
