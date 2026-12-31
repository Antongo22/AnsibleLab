"""Local Docker lab. Record public host keys obtained from our own containers."""
import os
import subprocess as sp
import time
from pathlib import Path
import socket
import yaml

STATE = Path(".state")
KEY = STATE / "id_ed25519"
NODES = ("blue", "green")
INVENTORY = STATE / "hosts.yml"
SSH_DEFAULTS = dict(ansible_host="127.0.0.1", ansible_user="student",
                    ansible_python_interpreter="/usr/local/bin/python3")


def compose(*args, capture=True):
    env = os.environ.copy()
    if KEY.with_suffix(".pub").exists():
        env["LAB_PUBLIC_KEY"] = KEY.with_suffix(".pub").read_text().strip()
    return sp.run(["docker", "compose", *args], env=env, text=True,
                  stdout=sp.PIPE if capture else None, check=True).stdout


def remote(node, *args):
    return compose("exec", "-T", node, *args).strip()


def inventory():
    if not INVENTORY.exists():
        raise SystemExit("Сначала выполни ./lab up")
    return yaml.safe_load(INVENTORY.read_text())["web"]["hosts"]


def up():
    if not KEY.exists():
        sp.run(["ssh-keygen", "-q", "-t", "ed25519", "-N", "", "-f", str(KEY)], check=True)
    compose("up", "-d", "--no-recreate", capture=False)
    hosts, keys = {}, []
    for node in NODES:
        def port(number):
            return int(compose("port", node, str(number)).strip().split(":")[-1])
        ssh, http = port(22), port(8080)
        for _ in range(50):
            try:
                with socket.create_connection(("127.0.0.1", ssh), timeout=1) as sock:
                    if sock.recv(50).startswith(b"SSH-"):
                        break
            except OSError:
                pass
            time.sleep(.2)
        else:
            raise SystemExit(f"SSH ещё не готов. Посмотри docker compose logs {node}")
        pub = remote(node, "cat", "/etc/ssh/ssh_host_ed25519_key.pub")
        keys.append(f"[127.0.0.1]:{ssh} {pub}")
        hosts[node] = {"ansible_port": ssh, "http_port": http}
    defaults = dict(SSH_DEFAULTS, ansible_ssh_private_key_file=str(KEY.resolve()))
    (STATE / "known_hosts").write_text("\n".join(keys) + "\n")
    INVENTORY.write_text(yaml.safe_dump({"web": {"hosts": hosts, "vars": defaults}},
                                        sort_keys=False))
    status()
    sp.run(["ansible","-i",str(INVENTORY),"web","-m","ansible.builtin.ping"],check=True)


def status():
    for node, cfg in inventory().items():
        print(f"{node:6}  SSH localhost:{cfg['ansible_port']}  HTTP http://127.0.0.1:{cfg['http_port']}/")
    print("HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.",flush=True)


def down():
    compose("down", capture=False)
    INVENTORY.unlink(missing_ok=True)
    (STATE / "known_hosts").unlink(missing_ok=True)
