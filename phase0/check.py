"""Check the archived evidence without downloading or running either engine."""
import csv
import hashlib
import json
from pathlib import Path

out = Path(__file__).resolve().parents[1] / "results"
data = json.loads((out/"verification.json").read_text())
checks = json.loads((out/"robustness.json").read_text())
assert len(checks) == 12 and all(x["repeat_equal"] for x in checks)
assert {(r["seed"],r["initialized"],r["cut"]) for r in checks} == {
    (seed, init, cut) for seed in (42,43,44) for init in (True, False) for cut in (3000,5300)}
assert all(not r["mismatch_counts"] for r in checks if r["initialized"])
assert data["normalized"]["matched_days"] >= 365
assert data["boundary"]["resumed_portfolios_match"]
assert len(json.loads((out/"diagnostics.json").read_text())) == 4
with (out/"continuity.csv").open() as f:
    errors = list(csv.DictReader(f))
for key,n in data["continuity"]["mismatches"].items():
    assert sum(e["field"] == key for e in errors) == n
groups = {"control": [], "treatment": [], "repeat": []}
with (out/"branches.csv").open() as f:
    for row in csv.DictReader(f):
        name = row.pop("branch")
        groups[name].append({k:int(v) for k,v in row.items()})
for name, rows in groups.items():
    assert len(rows) >= 366 and len(rows) == data[name]["run"]["days"] + 1
    assert hashlib.sha256(json.dumps(rows,sort_keys=True).encode()).hexdigest() == data[name]["run"]["sha256"]
    assert all(b["day"] == a["day"] + 1 for a,b in zip(rows,rows[1:]))
assert groups['repeat'] == groups['treatment']
for a,b in zip(groups['control'],groups['treatment']):
    assert {k for k in a if a[k]!=b[k]} <= {"level","output"}
assert data['first_different_output_day'] == next(
    a['day'] for a,b in zip(groups['control'],groups['treatment']) if a['output'] != b['output'])
print("PASS: 12 checkpoint comparisons, 3 daily traces, hashes and mismatch counts")
