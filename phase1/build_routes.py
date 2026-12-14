"""Generate public simulation inputs from a fresh seed, never from a user's saves."""

import json

from freight import HERE, generate
from sim import create


def build():
    seed = create()
    del seed["traceHash"]
    seed["engine"] = "web-1"
    routes = {"normal": generate([], 800)["rows"]}
    for days in (7, 15, 30, 60):
        rows = generate([[31, 31 + days]], 400)["rows"]
        assert rows[:31] == routes["normal"][:31]
        routes[str(days)] = rows
    (HERE / "web" / "routes.json").write_text(
        json.dumps(
            {"seed": seed, "routes": routes}, ensure_ascii=False, separators=(",", ":")
        )
        + "\n"
    )


if __name__ == "__main__":
    build()
