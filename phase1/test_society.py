"""Compare a full year of unassisted resident decisions across both runtimes."""

import json
import subprocess
from pathlib import Path

from app import Universe
from sim import advance


def main():
    u = Universe(":memory:")
    s = u.world
    assert not s.get("role")
    snapshot = json.dumps(s)
    original = [p["friend"] for p in s["people"]]
    advance(s, 365)
    assert s == advance(advance(json.loads(snapshot), 120), 245)
    rows = s["tape"][-365:]
    minds = [p["mind"] for p in s["people"]]
    assert all(
        m["days"] == 365 and len(m["memory"]) == 7 and m["skill"] > 30 for m in minds
    )
    assert all(
        0 <= m[k] <= 100
        for m in minds
        for k in ("energy", "mood", "skill", "trust", "lonely")
    )
    assert len({r["society"]["working"] for r in rows}) > 10
    changes = sum(p["friend"] != f for p, f in zip(s["people"], original))
    assert changes > 50
    assert sum(s["cash"]) == s["supply"]
    result = subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            """
import {readFileSync} from 'node:fs';
import {initialize} from './web/society.mjs';
import {advance} from './web/engine.mjs';
const {seed,routes}=JSON.parse(readFileSync('./web/routes.json'));
const s=advance(initialize(advance(seed,30,routes)),365,routes);
console.log(JSON.stringify([s.people,s.cash,s.tape.slice(-365).map(r=>[r.society,r.price,r.wages,r.spend])]));
""",
        ],
        cwd=Path(__file__).parent,
    )
    people, cash, stats = json.loads(result)
    assert stats == [[r["society"], r["price"], r["wages"], r["spend"]] for r in rows]
    assert people == s["people"] and cash == s["cash"]
    print(
        "PASS 365 days, replay and browser parity",
        changes,
        "changed contacts",
        sum(m["visits"] for m in minds),
        "visits",
        sum(100 - r["society"]["working"] for r in rows),
        "days off",
    )


if __name__ == "__main__":
    main()
