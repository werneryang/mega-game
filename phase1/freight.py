"""Compile deterministic OpenTTD road-freight traces. Only reveal closed days."""

import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
LAB = HERE.parent / ".lab"
GAME = LAB / "game"
BIN = GAME / "OpenTTD.app/Contents/MacOS/openttd"
CACHE = LAB / "traces"
WARM = 30
CONFIG = """[game_scripts]
Grain =
[game_creation]
map_x = 7
map_y = 7
[economy]
type = 0
[gui]
autosave_on_exit = true
"""


def generate(stops, days, force=False):
    # Every schedule starts from an identical game, including company creation.
    intervals = [[a + WARM, b + WARM] for a, b in stops]
    source = (
        (HERE / "gs/main.nut")
        .read_text()
        .replace("[]; // schedule", json.dumps(intervals) + ";")
    )
    key = hashlib.sha256(
        (source + CONFIG + str(days) + "15.3-16-1980").encode()
    ).hexdigest()
    CACHE.mkdir(exist_ok=True)
    target = CACHE / (key + ".json")
    if target.exists() and not force:
        return json.loads(target.read_text())
    with tempfile.TemporaryDirectory(dir=LAB) as folder:
        work = Path(folder)
        for name in ("baseset", "lang", "ai", "scripts", "game"):
            shutil.copytree(
                GAME / name, work / name, ignore=shutil.ignore_patterns("MarketLab")
            )
        gs = work / "game/Grain"
        gs.mkdir()
        shutil.copy(HERE / "gs/info.nut", gs)
        (gs / "main.nut").write_text(source)
        (work / "openttd.cfg").write_text(CONFIG)

        def run(ticks, args):
            cmd = [
                str(BIN),
                "-X",
                "-x",
                "-c",
                str(work / "openttd.cfg"),
                "-v",
                f"null:ticks={ticks}",
                "-s",
                "null",
                "-m",
                "null",
                "-d",
                "script=3",
                "-t",
                "1980",
                "-g",
                *args,
            ]
            log = subprocess.run(
                cmd, cwd=work, text=True, capture_output=True, timeout=120, check=True
            ).stderr
            if "[E]" in log or "FAILED" in log:
                raise RuntimeError(log[-1200:])
            return log.splitlines()

        run(100, ["-G", "16"])
        init = work / "seed.sav"
        (work / "save/autosave/exit.sav").rename(init)
        lines = run((days + WARM + 4) * 74, [str(init)])
        towns = [
            list(map(int, l.split("TOWN ")[1].split())) for l in lines if " TOWN " in l
        ]
        trace = [
            list(map(int, l.split("GRAIN ")[1].split()))
            for l in lines
            if " GRAIN " in l
        ]
        if (
            len(towns) != 7
            or len(trace) <= days + WARM
            or any(
                len(row) != 10 or row[0] != i or row[1] < 0
                for i, row in enumerate(trace)
            )
        ):
            raise RuntimeError("Incomplete OpenTTD route: " + str(lines[-3:]))
        result = {"towns": towns, "rows": trace[WARM : WARM + days + 1]}
        tmp = work / "trace.json"
        tmp.write_text(json.dumps(result))
        tmp.replace(target)
        return result


if __name__ == "__main__":
    for stops in ([], [[31, 61]]):
        t = generate(stops, 400)
        print(t["towns"])
        print([sum(x[1] for x in t["rows"][a : a + 30]) for a in range(1, 362, 30)])
