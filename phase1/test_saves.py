"""Verify durable daily saves, interventions, repeated branch generation and cache extension."""

from pathlib import Path
from tempfile import TemporaryDirectory

from app import Universe
from sim import sha


def verify_storage(path):
    u = Universe(path)
    start = sha(u.world)
    out = u.dispatch({"op": "experiment", "duration": 30})["experiment"]
    assert sha(u.world) == start
    _, arm = u.read(out["arms"][1]["id"])
    u.dispatch({"op": "intervene", "duration": 30})
    assert u.world["day"] == 31 and u.world["tape"][-1]["halted"]
    try:
        u.dispatch({"op": "experiment", "duration": 15})
    except ValueError:
        pass
    else:
        raise AssertionError("overlapping closure accepted")
    u.db.close()
    u = Universe(path)
    for n in (7, 7, 7, 7, 1):
        u.dispatch({"op": "step", "days": n})
    assert sha(u.world) == sha(arm)
    u.dispatch({"op": "step", "days": 1})
    assert not u.world["tape"][-1]["halted"]
    u.dispatch({"op": "load", "id": 1})
    assert sha(u.world) == start
    u.dispatch({"op": "step", "days": 365})
    u.dispatch({"op": "step", "days": 7})
    assert u.world["day"] == 402
    u.db.close()
    print(
        "PASS: persisted restart, manual vs paired outage, auto-resume, restore and day 402"
    )


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        verify_storage(Path(tmp) / "test.sqlite")
