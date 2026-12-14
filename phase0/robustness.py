"""Cross-check checkpoint paths without any admin or market interventions."""
import json
from verify import batch, SAVE, OUT


def compare(seed, cut, direct, initial):
    save = SAVE / "alternate.sav"
    head, _ = batch(7, seed=seed, ticks=cut, load=initial, checkpoint=save)
    assert head == direct[:len(head)]
    resumed, _ = batch(7, seed=seed, ticks=10000, load=save)
    again, _ = batch(7, seed=seed, ticks=10000, load=save)
    assert resumed == again
    lookup = {r['day']:r for r in direct}
    changes = {}
    for r in resumed[1:]:
        for k, v in r.items():
            if v != lookup[r["day"]][k]:
                changes.setdefault(k, []).append(r["day"] - resumed[0]["day"])
    return dict(seed=seed, initialized=initial is not None, cut=cut, day=resumed[0]["day"], days=len(resumed)-1,
                repeat_equal=again == resumed,
                first_diff_after_days={k:v[0] for k,v in changes.items()},
                mismatch_counts={k:len(v) for k,v in changes.items()})


if __name__ == "__main__":
    checks = []
    for seed in (42, 43, 44):
        init = SAVE / "seed.sav"
        batch(7, seed=seed, ticks=3000, checkpoint=init)
        for initial in (None, init):
            direct, _ = batch(7, seed=seed, ticks=17500, load=initial)
            for cut in (3000, 5300):
                checks.append(compare(seed, cut, direct, initial))
                print(checks[-1], flush=True)
    (OUT/"robustness.json").write_text(json.dumps(checks, indent=2)+"\n")
