"""End-to-end acceptance test and evidence builder. No web server required."""

import copy
import csv
import json
from pathlib import Path

from freight import generate
from sim import advance, create, sha, step, totals

if __name__ == "__main__":
    out = Path(__file__).resolve().parents[1] / "phase2" / "data"
    out.mkdir(parents=True, exist_ok=True)
    annual = generate([], 400, True)
    interrupted = generate([[31, 61]], 400, True)
    assert interrupted["rows"][:31] == annual["rows"][:31]
    s = create()
    initial = copy.deepcopy(s)
    rows = []
    for day in range(1, 366):
        balances = s["cash"].copy()
        stock = s["grain"]
        debt = s["debt"].copy()
        step(s, annual["rows"][day])
        for a, b, amt, kind in s["journal"]:
            balances[a] -= amt
            balances[b] += amt
            if kind == "授信":
                debt[b - 100] += amt
            if kind == "还本":
                debt[a - 100] -= amt
        assert balances == s["cash"] and debt == s["debt"]
        r = s["tape"][-1]
        assert stock + r["accepted"] * 50 - r["meals"] == s["grain"]
        assert all(min(p["shares"]) >= 0 for p in s["people"])
        rows.append(
            [
                day,
                *[r[k] for k in ("received", "grain", "sold", "wages", "spend")],
                *r["profits"],
                *r["price"],
                *r["volume"],
            ]
        )
    s["traceHash"] = sha(annual["rows"][:366])
    base = advance(initial, 30)
    state = sha(base)
    restored = json.loads(json.dumps(base))
    assert advance(restored, 335) == s
    ctrl = advance(copy.deepcopy(base), 30)
    exp = copy.deepcopy(base)
    exp["stops"] = [[31, 61]]
    advance(exp, 30)
    assert sha(base) == state
    repeat = json.loads(json.dumps(base))
    repeat["stops"] = [[31, 61]]
    advance(repeat, 7)
    advance(repeat, 23)
    assert repeat == exp
    a, b = totals(ctrl, 30), totals(exp, 30)
    assert all(b[k] < a[k] for k in ("received", "sold", "wages", "spend"))
    assert b["price"] != a["price"] and b["profits"][2] < a["profits"][2]
    assert all(v > 0 for v in totals(s, 0)["volume"])
    continued = advance(copy.deepcopy(exp), 305)
    assert (
        continued["tape"][60]["halted"] is False
        and totals(continued, 60)["received"] > 0
    )
    proof = {
        "seed": 42,
        "mapSeed": 16,
        "base": state,
        "year": totals(s, 0),
        "cash": s["supply"],
        "day365": sha(s),
        "checkpointEqual": True,
        "accountDays": 365,
        "comparison": {
            "first": 31,
            "last": 60,
            "control": a,
            "outage": b,
            "repeated": sha(exp),
        },
        "restoredRoute": totals(continued, 60)["received"],
    }
    (out / "acceptance.json").write_text(json.dumps(proof, indent=2) + "\n")
    with (out / "year.csv").open("w") as f:
        w = csv.writer(f)
        w.writerow(
            [
                "day",
                "tons",
                "stock_portions",
                "sold",
                "wages_cents",
                "spend_cents",
                "farm_pnl",
                "link_pnl",
                "mill_pnl",
                "shop_pnl",
                "service_pnl",
                "mill_close",
                "link_close",
                "mill_volume",
                "link_volume",
            ]
        )
        w.writerows(rows)
    print(json.dumps(proof, indent=2))
