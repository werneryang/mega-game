"""Run in a single process on Apple Silicon. Only exchanges small JSON messages."""
import csv
import hashlib
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

from market import ImpactOrderAgent, OPEN, session
from server import BASE, GAME, LAB, ROOT, config, server

HERE = Path(__file__).resolve().parent
OUT = ROOT / "results"
SAVE = GAME / "save"
COLS = "day population towns sites site cargo output level last balance0".split()


def digest(rows):
    return hashlib.sha256(json.dumps(rows, sort_keys=True).encode()).hexdigest()


def batch(size, seed=42, ticks=27500, load=None, checkpoint=None):
    config(size)
    exitfile = SAVE / "autosave/exit.sav"
    if checkpoint:
        exitfile.unlink(missing_ok=True)
        path = GAME / "openttd.cfg"
        path.write_text(path.read_text().replace("autosave_on_exit = false", "autosave_on_exit = true"))
    args = ["-g", str(load)] if load else ["-g", "-G", str(seed)]
    t = time.perf_counter()
    proc = subprocess.run(["/usr/bin/time", "-l", *BASE, "-v", f"null:ticks={ticks}",
                           "-s", "null", "-m", "null", *args], cwd=GAME, timeout=90,
                          capture_output=True, text=True, check=True)
    dt = time.perf_counter() - t
    if checkpoint:
        shutil.move(exitfile, checkpoint)
    lines = re.findall(r"\] MU ([0-9 -]+)", proc.stderr)
    assert lines, proc.stderr[-1000:]
    rows = [dict(zip(COLS, map(int, s.split()[1:]), strict=True)) for s in lines]
    assert all(b['day'] == a['day'] + 1 for a, b in zip(rows, rows[1:]))
    rss = int(re.search(r"(\d+)\s+maximum resident set size", proc.stderr)[1])
    meta = dict(map_side=2**size, seed=seed, ticks=ticks, days=len(rows)-1, first=rows[0],
                final=rows[-1], sha256=digest(rows), seconds=round(dt, 3), peak_MiB=round(rss/2**20, 2))
    return rows, meta


def save_now(admin, name):
    path = SAVE / (name + ".sav")
    path.unlink(missing_ok=True)
    admin.command("save " + name)
    for _ in range(50):
        if path.exists() and path.stat().st_size > 0:
            return path
        time.sleep(.05)
    raise TimeoutError(name)


def state(msg):
    return {k: msg[k] for k in COLS}


def branch(base, name, discount):
    with server(base) as a:
        snapshot = a.request()
        assert snapshot["paused"] and snapshot["last"] == 0
        book = session(snapshot["output"], discount, boundary=True)
        assert book == session(snapshot["output"], discount)
        # Intervention rule for this test only. No company receives secondary-market proceeds.
        level = snapshot['level'] * (2 if book["filled"] else 1)
        site = snapshot["site"]
        invalid = a.request(seq=1, site=site, level=129)
        skipped = a.request(seq=2, site=site, level=level)
        assert invalid['status'] == skipped['status'] == 'rejected'
        assert state(invalid) == state(skipped) == state(snapshot)
        result = a.request(seq=1, site=site, level=level)
        assert result["status"] == "applied" and result["level"] == level
        stale = a.request(seq=1, site=site, level=5)
        assert stale["status"] == "stale" and state(stale) == state(result)
        assert result["paused"] and snapshot['day'] == result['day']
        path = save_now(a, name)
    with server(path) as a:
        restored = a.request(seq=1, site=site, level=5)
        assert state(restored) == state(result) and restored["status"] == "stale"
    rows, meta = batch(7, load=path, ticks=27500)
    assert rows[0] == state(result) and meta["days"] >= 365
    assert all(r['last'] == 1 and r['site'] == site and r['level'] == level for r in rows)
    return rows, dict(input=snapshot, market=book, write=result, after_restart=restored,
                      run=meta, rejected=["level 129", "sequence gap", "stale before and after restart"])


def main():
    assert __debug__, "Assertions required"
    shutil.copytree(HERE / "gs", GAME / "game/MarketLab", dirs_exist_ok=True)
    OUT.mkdir(exist_ok=True)
    data = {"openttd": "15.3 macOS universal", "opengfx": "8.0",
            "abides": "1a7218a12189c8bbcc46f49f97da8c448cb4e823", "python": sys.version.split()[0]}
    try:
        session(80, agent=ImpactOrderAgent)
    except AttributeError as exc:
        assert "get_wake_frequency" in str(exc)
        data["upstream_agent_error"] = str(exc)
    else:
        raise AssertionError("Review upstream agent change")
    cutoff = data["cutoff_probe"] = session(80, cutoff=OPEN + 500000)
    assert cutoff['actual'] > cutoff['requested']
    assert session(80, boundary=True) == session(80)
    data["boundary"] = dict(interrupted_before_order=True, actual_ns=OPEN + 500000,
                            resumed_portfolios_match=True)
    data["scaling"] = [json.loads(subprocess.check_output(
        [sys.executable, str(HERE/"scale.py"), str(n)])) for n in (10, 100, 1000)]
    print("market probes complete", flush=True)
    raw, baseline = batch(7, ticks=33000)
    repeat, same = batch(7, ticks=33000)
    other, changed = batch(7, seed=43, ticks=33000)
    assert raw == repeat and raw != other
    data['city'] = [baseline, same, changed, batch(8)[1], batch(9)[1]]
    print("city probes complete", flush=True)
    warm = SAVE / "warm.sav"
    head, warm_meta = batch(7, ticks=5300, checkpoint=warm)
    tail, restored = batch(7, load=warm)
    assert head == raw[:len(head)]
    ref = raw[len(head):len(head)-1+len(tail)]
    assert len(ref) >= 365 and len(ref) == len(tail)-1
    # Continuity is an evaluation outcome, not an assumption. Compare by economic day.
    delta = {k: [(x["day"],x[k],y[k]) for x,y in zip(ref,tail[1:]) if x[k] != y[k]] for k in COLS}
    assert not delta["day"]
    again, _ = batch(7, load=warm)
    assert again == tail
    data["continuity"] = dict(warm=warm_meta, restored=restored, days_compared=len(ref),
        identical_repeat_load=again == tail, uninterrupted_equals_load=ref == tail[1:],
        mismatches={k:len(v) for k,v in delta.items()}, first_diff={k:v[0] for k,v in delta.items() if v})
    with (OUT / "continuity.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["day", "field", "continuous", "resumed"])
        for key, changes in delta.items():
            for day, x, y in changes:
                w.writerow([day,key,x,y])
    # Null-driver new games lack a human company. A first offline load creates one.
    # Use identical initialisation paths for ALL experimental branches.
    initial, normalized = SAVE/"initial.sav", SAVE/"normalized.sav"
    batch(7, ticks=3000, checkpoint=initial)
    continuous, _ = batch(7, ticks=31000, load=initial)
    prefix, _ = batch(7, ticks=2300, load=initial, checkpoint=normalized)
    resumed, _ = batch(7, ticks=27500, load=normalized)
    assert continuous[:len(prefix)] == prefix and prefix[0]["balance0"] == 100000
    reference = {r["day"]: r for r in continuous}
    assert all(reference[r["day"]] == r for r in resumed[1:]) and len(resumed)>365
    data["normalized"] = dict(first_balance=prefix[0]["balance0"], matched_days=len(resumed)-1,
                              daily_sha256=digest(resumed[1:]))
    with server(normalized) as probe:
        start = probe.request()
        plus = probe.request(cash_probe=123)
        minus = probe.request(cash_probe=-123)
        assert plus['balance0'] == start['balance0'] + 123 and state(minus) == state(start)
        assert all(x['paused'] for x in (start, plus, minus))
        data["company_probe"] = [start,plus,minus]
    with server(normalized) as a:
        before = a.request()
        assert before["paused"]
        time.sleep(.15)
        later = a.request()
        assert state(before) == state(later) and later["tick"] > before["tick"]
        base = save_now(a, "base")
    data["pause"] = [before, later]
    data["base_save_sha256"] = hashlib.sha256(base.read_bytes()).hexdigest()
    runs = {}
    for name, discount in [("control", 5), ("treatment", 0), ("repeat", 0)]:
        rows, record = branch(base, name, discount)
        assert state(record["input"]) == state(before)
        runs[name] = rows
        data[name] = record
        print(name, record["market"], record["run"]["final"], flush=True)
    assert runs["repeat"] == runs["treatment"]
    assert data["treatment"]["market"] == data["repeat"]["market"]
    assert data["base_save_sha256"] == hashlib.sha256(base.read_bytes()).hexdigest()
    differences = [b['day'] for a,b in zip(runs["control"],runs["treatment"],strict=True)
                   if a['output'] != b['output']]
    assert differences
    data["first_different_output_day"] = differences[0]
    with (OUT / "branches.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["branch"] + COLS)
        w.writeheader()
        for name, rows in runs.items():
            w.writerows(dict(branch=name, **r) for r in rows)
    (OUT / "verification.json").write_text(json.dumps(data, indent=2) + "\n")
    print("PASS: bridge and repeated branches. Continuous vs resumed:", data["continuity"]["mismatches"])


if __name__ == "__main__":
    main()
