"""Replay syntax-panel commands in a disposable copy with its own SSH hosts."""
import json
import difflib
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess as sp
import sys
import time

ROOT = Path(__file__).resolve().parents[1]


def normalized(text, path, topic):
    """Keep the data and task order. Ignore machine-specific presentation."""
    for folder in (path.resolve(), path, ROOT):
        text = text.replace(str(folder), "/home/student/AnsibleLab")
    text = "\n".join(line.rstrip() for line in text.strip("\n").splitlines())
    if topic == "config":
        # These settings belong to the test harness, not to the classroom example.
        text = re.sub(r"^(ANSIBLE_HOME|ANSIBLE_NOCOLOR|PAGER)\(.*\n", "", text, flags=re.M)
    if topic == "install":
        # pip versions expose different metadata for the same wheel.
        fields = dict(line.split(":", 1) for line in text.splitlines() if ":" in line)
        return [re.sub(r"python3\.\d+", "python3", fields[k]) for k in ("Name", "Version", "Location")]
    if topic == "vault":
        # argparse wraps and groups help differently across Python releases.
        return re.findall(r"--[\w-]+", text.split("options:")[-1])
    if topic == "galaxy":
        return text.split()
    if topic in ("10", "11", "12", "15", "priority", "kernel"):
        text = re.sub(r"(localhost:|127\.0\.0\.1:)\d+", r"\1PORT", text)
        # Parallel hosts can finish in either order. Sort complete responses,
        # keeping the message attached to the host that actually returned it.
        pair = r"((?:green \| SUCCESS|ok: \[green\])(?: => \{[^}]*\})?)\n" \
               r"((?:blue \| SUCCESS|ok: \[blue\])(?: => \{[^}]*\})?)"
        text = re.sub(pair, r"\2\n\1", text)
    return text.splitlines()


def verify_retention(path, env, initial_log):
    """Replay the role parameters, extra variables and repeat in lesson 09."""
    directory = path / "examples/syntax/09"
    policy = directory / "policy.env"
    # The syntax example has already created the file with the default 7.
    for playbook, override, days, changed in [
        ("custom.yml", False, 14, 1),
        ("custom.yml", True, 30, 1),
        ("custom.yml", False, 14, 1),
        ("example.yml", False, 7, 1),
        ("example.yml", True, 30, 1),
        ("example.yml", True, 30, 0),
    ]:
        command = ["ansible-playbook", playbook]
        if override:
            command.extend(["-e", "days=30"])
        result = sp.run(command, cwd=directory, env=env, stdin=sp.DEVNULL,
                        capture_output=True, text=True, timeout=60, check=True)
        if (policy.read_text() != f"KEEP_DAYS={days}\n" or policy.stat().st_mode & 0o777 != 0o640
                or f"changed={changed}" not in result.stdout):
            raise RuntimeError(f"Unexpected result for {command}: {policy.read_text()!r}\n{result.stdout}")
        if changed and normalized(result.stdout, path, "09") != normalized(initial_log, path, "09"):
            raise RuntimeError(f"Lesson 09 log differs for {command}: {result.stdout}")
    print("✓ 09 retention: role parameter, override, defaults and repeat", flush=True)


def verify_syntax(path, env):
    cases = json.loads(sp.check_output(
        ["node", "web/syntax-material.mjs", "--cases"], cwd=ROOT, text=True))
    for folder in ("intro", "syntax"):
        shutil.copytree(ROOT / "examples" / folder, path / "examples" / folder,
                        ignore=shutil.ignore_patterns(
                            "collections", "out", ".ansible", "secrets.yml", "label.txt", "notice.txt",
                            "cache.env", "policy.env", "log.env", "health.txt", "list.txt", "data"))
    shutil.copy2(ROOT / "examples/kernel.yml", path / "examples/kernel.yml")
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
            # Keep cwd and environment between commands, but compare stdout for
            # each command separately so lines cannot move between examples.
            script = "\nprintf '\\0'\n".join(step["command"] for step in case["steps"])
            result = sp.run(["bash", "-eu", "-o", "pipefail", "-c", script],
                            cwd=path, env=env, stdin=sp.DEVNULL, capture_output=True,
                            text=True, timeout=90)
            if result.returncode:
                raise RuntimeError(f"Syntax {topic}: {case['run']}\n" + result.stderr[-1000:] + result.stdout[-1500:])
            for step, output in zip(case["steps"], result.stdout.split("\0"), strict=True):
                if step["command"].startswith("cat "):
                    filename = step["command"][4:]
                    if (path / filename).read_text() != step["output"] + "\n":
                        raise RuntimeError(f"Syntax {topic}: содержимое {filename} не совпадает со слайдом")
                if not output and not step["output"]:
                    continue
                # The slides show a Mac. CI runs both the controller and the SSH targets on Linux.
                if topic == "kernel" and "-i examples/intro/" in step["command"]:
                    step["output"] = step["output"].replace("Darwin", os.uname().sysname)
                expected = normalized(step["output"], path, topic)
                actual = normalized(output, path, topic)
                if actual != expected:
                    diff = difflib.unified_diff(expected, actual, "slide", "stdout", lineterm="")
                    raise RuntimeError(f"Syntax {topic}: {step['command']}\n" + "\n".join(diff)[:1700])
            if topic == "09":
                play = next(s for s in case["steps"] if s["command"].startswith("ansible-playbook "))
                verify_retention(path, env, play["output"])
            print("✓ Syntax", topic, flush=True)
        finally:
            if server:
                server.terminate()
                server.wait(timeout=10)
