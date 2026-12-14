"""Local single-user simulation. The browser only renders and sends commands."""

import argparse
import json
import sqlite3
import threading
import time
import traceback
import webbrowser
import zlib
from copy import deepcopy
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from freight import HERE, LAB
from resident import join, plan
from sim import RULE, advance, create, sha, totals, trading, upgrade
from society import customize, initialize


def pack(obj):
    return zlib.compress(
        json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode(), 1
    )


def unpack(data):
    return json.loads(zlib.decompress(data))


class Universe:
    def __init__(self, path):
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.execute(
            "CREATE TABLE IF NOT EXISTS saves(id INTEGER PRIMARY KEY,name TEXT,day INT,hash TEXT,data BLOB)"
        )
        self.lock = threading.RLock()
        self.play = 0
        self.error = ""
        self.active = "主世界"
        if self.db.execute("SELECT 1 FROM saves WHERE id=0").fetchone():
            self.active, self.world = self.read(0)
        else:
            self.world = initialize(advance(create(), 30))
            with self.db:
                self.record("初始世界", self.world)
                self.record(self.active, self.world, 0)

    def record(self, name, s, i=None):
        day = s["day"]
        if i != 0 and s.get("live"):
            h, m = divmod(s["live"]["minute"], 60)
            name += f" · 盘中 {h:02}:{m:02}"
            day += 1
        cur = self.db.execute(
            "INSERT OR REPLACE INTO saves VALUES(?,?,?,?,?)",
            (i, name, day, sha(s), pack(s)),
        )
        return cur.lastrowid

    def read(self, i):
        rec = self.db.execute(
            "SELECT name,hash,data FROM saves WHERE id=?", (i,)
        ).fetchone()
        if not rec:
            raise ValueError("存档不存在")
        name, h, data = rec
        state = unpack(data)
        if state["rule"] not in (1, RULE) or sha(state) != h:
            raise ValueError("存档版本或校验值不匹配")
        return name.split(" · 盘中 ")[0], initialize(upgrade(state))

    def update(self, name, s):
        with self.db:
            self.record(name, s, 0)
        self.world = s
        self.active = name

    def tick(self):
        while True:
            with self.lock:
                rate = self.play
                if rate:
                    try:
                        self.update(self.active, advance(deepcopy(self.world), 1))
                    except Exception as exc:  # noqa: BLE001 - Pause the loop and report a failed day.
                        traceback.print_exc()
                        self.play = 0
                        self.error = str(exc)
            time.sleep(1 / rate if rate else 0.15)

    def view(self):
        s = self.world
        return {
            "world": {**s, "tape": s["tape"][-90:]},
            "revision": sha(s),
            "name": self.active,
            "speed": self.play,
            "error": self.error,
            "saves": [
                {"id": i, "name": n, "day": d}
                for i, n, d in self.db.execute(
                    "SELECT id,name,day FROM saves WHERE id>0 ORDER BY id DESC"
                )
            ],
        }

    def dispatch(self, m):
        op = m["op"]
        self.error = ""
        self.play = 0
        s = self.world
        if op in ("open", "order", "cancel", "hour", "close", "release"):
            if m.get("revision") != sha(s):
                raise ValueError("行情或世界已更新，请刷新后核对")
            self.update(self.active, initialize(trading(deepcopy(s), m)))
        elif s["live"] and op not in ("pause", "save", "load"):
            raise ValueError("请先在交易所完成收盘")
        elif op in ("join", "plan"):
            if m.get("revision") != sha(s):
                raise ValueError("行情或世界已更新，请刷新后核对")
            world = deepcopy(s)
            if op == "join":
                join(world, m)
                if m.get("custom"):
                    customize(world["people"][m["id"]], m["custom"])
            else:
                plan(world, m)
            with self.db:
                if op == "join":
                    self.record("入住前", s)
                self.record(self.active, world, 0)
            self.world = world
        elif op == "play":
            if m["rate"] not in [0, 1, 3, 7]:
                raise ValueError("无效速度")
            self.play = m["rate"]
        elif op == "step":
            if m["days"] not in (1, 7, 30, 365):
                raise ValueError("无效时长")
            self.update(self.active, advance(deepcopy(s), m["days"]))
        elif op == "save":
            with self.db:
                self.record("手动 · " + self.active, s)
        elif op in ("load", "fresh"):
            if op == "fresh":
                name, world = "新世界", initialize(advance(create(), 30))
            else:
                name, world = self.read(int(m["id"]))
            with self.db:
                self.record("切换前 · " + self.active, s)
            self.update(
                name.removeprefix("切换前 · ").removeprefix("手动 · ")[:20], world
            )
        elif op in ("experiment", "intervene"):
            n = m["duration"]
            if n not in (7, 15, 30, 60):
                raise ValueError("无效实验")
            start = s["day"]
            if any(b > start + 1 for a, b in s["stops"]):
                raise ValueError("请先推进至线路恢复")
            sham = deepcopy(s)
            shock = deepcopy(s)
            shock["stops"].append([start + 1, start + n + 1])
            if op == "intervene":
                advance(shock, 1)
                with self.db:
                    base = self.record("停运前", s)
                    name = f"停运 #{base}"
                    self.record(name, shock, 0)
                self.world, self.active = shock, name
                return self.view()
            advance(sham, n)
            advance(shock, n)
            with self.db:
                base = self.record("实验起点", s)
                left = self.record(f"对照 #{base}", sham)
                right = self.record(f"停运 #{base}", shock)
            return {
                **self.view(),
                "experiment": {
                    "start": start,
                    "n": n,
                    "base": base,
                    "arms": [
                        {
                            "id": i,
                            "totals": totals(w, start),
                            "series": w["tape"][start:],
                        }
                        for i, w in [(left, sham), (right, shock)]
                    ],
                },
            }
        elif op != "pause":
            raise ValueError("未知操作")
        return self.view()


class Handler(BaseHTTPRequestHandler):
    def reply(self, data, kind="application/json", status=200):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
        self.send_response(status)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path in ("/api/state", "/api/export"):
            with u.lock:
                if self.path.endswith("export"):
                    return self.reply(u.world)
                return self.reply(u.view())
        static = {
            "/": ("index.html", "text/html"),
            "/locale.js": ("locale.js", "text/javascript"),
            "/market.js": ("market.js", "text/javascript"),
            "/market.css": ("market.css", "text/css"),
            "/life.js": ("life.js", "text/javascript"),
            "/life.css": ("life.css", "text/css"),
            "/ui.js": ("ui.js", "text/javascript"),
            "/map.js": ("map.js", "text/javascript"),
            "/style.css": ("style.css", "text/css"),
        }
        pathname = self.path.partition("?")[0]
        if pathname not in static:
            return self.send_error(404)
        file, kind = static[pathname]
        content = (HERE / "web" / file).read_bytes()
        if file == "index.html":
            content = content.replace(b"<html ", b"<html data-native ", 1)
        self.reply(content, kind)

    def do_POST(self):
        if (
            self.path != "/api/action"
            or self.headers.get("Content-Type") != "application/json"
            or (
                self.headers.get("Origin") not in (None, url)
                or self.headers.get("Host") != url[7:]
            )
        ):
            return self.send_error(403)
        try:
            n = int(self.headers.get("Content-Length", 0))
            if not 0 < n <= 1024:
                raise ValueError("请求过长")
            with u.lock:
                payload = u.dispatch(json.loads(self.rfile.read(n)))
        except Exception as err:  # noqa: BLE001 - Keep the last closed day available after an API error.
            traceback.print_exc()
            return self.reply({"error": str(err)[:180]}, status=400)
        self.reply(payload)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--test", action="store_true")
    parser.add_argument("--open", action="store_true")
    opts = parser.parse_args()
    http = ThreadingHTTPServer(("127.0.0.1", opts.port), Handler)
    url = f"http://127.0.0.1:{http.server_port}"
    u = Universe(":memory:" if opts.test else LAB / "universe.sqlite")
    threading.Thread(target=u.tick, daemon=True).start()
    print(url, flush=True)
    if opts.open:
        webbrowser.open(url)
    http.serve_forever()
