"""Replay syntax-panel commands in a disposable copy with its own SSH hosts."""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess as sp
import sys
import time

ROOT = Path(__file__).resolve().parents[1]


def verify_syntax(path, env):
    cases = json.loads(sp.check_output(
        ["node", "web/syntax-material.mjs", "--cases"], cwd=ROOT, text=True))
    for folder in ("intro", "syntax"):
        shutil.copytree(ROOT / "examples" / folder, path / "examples" / folder,
                        ignore=shutil.ignore_patterns(
                            "collections", "out", ".ansible", "secrets.yml", "label.txt", "notice.txt",
                            "cache.env", "policy.env", "log.env", "health.txt", "list.txt", "data"))
    env = dict(env, PATH=str(path / ".venv/bin")+os.pathsep+env["PATH"],
               ANSIBLE_HOME=str(path / ".state/ansible"), ANSIBLE_NOCOLOR="1",
               ANSIBLE_PAGER="cat", PAGER="cat", PYTHONWARNINGS="ignore:DSA is deprecated")
    env.pop("ANSIBLE_CONFIG", None)
    for case in cases:
        topic = case["id"]
        server = None
        try:
            if "prepare" in case:
                # The public example uses 18763. Reserve an ephemeral port for tests.
                with socket.socket() as sock:
                    sock.bind(("127.0.0.1", 0))
                    port = sock.getsockname()[1]
                play = path / "examples/syntax/13/example.yml"
                play.write_text(play.read_text().replace(":18763/", f":{port}/"))
                args = case["prepare"].replace("18763", str(port)).split()
                server = sp.Popen([sys.executable, *args[1:]], cwd=path, env=env)
                for _ in range(100):
                    if server.poll() is not None:
                        raise RuntimeError("Could not start the lecture HTTP example")
                    try:
                        with socket.create_connection(("127.0.0.1", port), timeout=.2):
                            break
                    except OSError:
                        time.sleep(.05)
                else:
                    raise RuntimeError("Timed out waiting for the local HTTP server")
            result = sp.run(["bash", "-eu", "-o", "pipefail", "-c", case["run"]],
                            cwd=path, env=env, stdin=sp.DEVNULL, capture_output=True,
                            text=True, timeout=90)
            if result.returncode or case["out"] not in result.stdout:
                raise RuntimeError(f"Syntax {topic}: {case['run']}\nExpected {case['out']!r}\n"
                                   + result.stderr[-1000:] + result.stdout[-1500:])
            print("✓ Syntax", topic, flush=True)
        finally:
            if server:
                server.terminate()
                server.wait(timeout=10)
