"""Loopback-only harness for the OpenTTD 15.3 admin protocol."""
from contextlib import contextmanager
from pathlib import Path
import json
import secrets
import socket
import struct
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / ".lab"
GAME = LAB / "game"
BIN = GAME / "OpenTTD.app/Contents/MacOS/openttd"
BASE = [str(BIN), "-X", "-x", "-c", str(GAME / "openttd.cfg"), "-d", "script=3,net=3"]
HOST = "127.0.0.1"


def config(size=7, network=""):
    (GAME / "openttd.cfg").write_text(
        f"[game_scripts]\nMarketLab =\n[game_creation]\nmap_x = {size}\nmap_y = {size}\n"
        "[construction]\ncommand_pause_level = 2\n[economy]\ntype = 0\n[gui]\nautosave_on_exit = false\n" + network)


def port():
    with socket.socket() as s:
        s.bind((HOST, 0))
        return s.getsockname()[1]


class Admin:
    def __init__(self, sock, password):
        self.sock = sock
        self.send(0, password.encode() + b"\0MarketLab\0v1\0")
        self.wait(104)
        self.send(2, struct.pack("<HH", 9, 64))

    def send(self, code, payload):
        self.sock.sendall(struct.pack("<HB", 3 + len(payload), code) + payload)

    def exact(self, n):
        data = bytearray()
        while len(data) < n:
            chunk = self.sock.recv(n - len(data))
            if not chunk:
                raise EOFError("OpenTTD disconnected")
            data.extend(chunk)
        return data

    def wait(self, code):
        while True:
            n, kind = struct.unpack("<HB", self.exact(3))
            if n < 3:
                raise ValueError(n)
            msg = self.exact(n - 3)
            if kind == code:
                return msg.rstrip(b"\x00")
            if kind in (100, 101, 102, 106):
                raise RuntimeError((kind, msg))

    def request(self, **data):
        self.send(6, json.dumps(data).encode() + b"\0")
        return json.loads(self.wait(124))

    def command(self, cmd):
        self.send(5, cmd.encode() + b"\0")
        self.wait(125)


@contextmanager
def server(save=None):
    gameport, adminport = port(), port()
    while adminport == gameport:
        adminport = port()
    password = secrets.token_hex(12)
    config(network=f"[network]\nserver_game_type = local\nserver_admin_port = {adminport}\n"
           f"allow_insecure_admin_login = true\nadmin_password = {password}\n"
           f"server_password = {secrets.token_hex(10)}\nmin_active_clients = 0\n"
           "[server_bind_addresses]\n127.0.0.1\n")
    args = BASE + ["-D", f"{HOST}:{gameport}"] + (["-g", str(save)] if save else ["-G", "42"])
    path = LAB / ("resume.log" if save else "server.log")
    with path.open("w") as log:
        p = subprocess.Popen(args, cwd=GAME, stdin=subprocess.PIPE, stdout=log, stderr=log)
        try:
            for _ in range(100):
                if p.poll() is not None:
                    raise RuntimeError(path.read_text()[-1200:])
                try:
                    sock = socket.create_connection((HOST, adminport), 4)
                    break
                except ConnectionRefusedError:
                    time.sleep(.05)
            else:
                raise TimeoutError(path.read_text()[-1200:])
            with sock:
                a = Admin(sock, password)
                time.sleep(.25)
                yield a
        finally:
            if p.poll() is None:
                p.stdin.write(b"quit\n")
                p.stdin.flush()
                try:
                    p.wait(3)
                except subprocess.TimeoutExpired:
                    p.kill()
                    p.wait()
            config()
