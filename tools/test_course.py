"""Acceptance checks use disposable work, progress, ports and Compose services."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import uuid

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--syntax", action="store_true", help="Also test the syntax examples (requires Node.js)")
    parser.add_argument("--syntax-only", action="store_true", help="Only test the syntax examples")
    args = parser.parse_args()
    if not (ROOT / ".venv/bin/ansible-playbook").exists():
        raise SystemExit("Сначала запусти ./lab doctor")
    with tempfile.TemporaryDirectory(prefix="lab-course-") as directory:
        path = Path(directory)
        for folder in ("tools", "lessons", "starters", "solutions", "infra"):
            shutil.copytree(ROOT / folder, path / folder, ignore=shutil.ignore_patterns("__pycache__"))
        shutil.copytree(path / "starters", path / "work")
        for file in ("ansible.cfg", "lab", "compose.yaml", "inventory.yml"):
            shutil.copy2(ROOT / file, path / file)
        (path / ".venv").symlink_to(ROOT / ".venv", target_is_directory=True)
        env = dict(os.environ, COMPOSE_PROJECT_NAME="ansiblelab-test-" + uuid.uuid4().hex[:12])
        env.pop("COMPOSE_FILE", None)

        def run(*cmd, **kwargs):
            return subprocess.run(cmd, cwd=path, env=env, text=True, **kwargs)

        def reject(n, reason="✗"):
            result = run("./lab", "check", str(n), capture_output=True)
            out = result.stdout + result.stderr
            if result.returncode != 1 or reason not in out or "Traceback" in out:
                raise RuntimeError(f"Проверка {n:02} не отклонила ошибку ожидаемым образом.\n{out}")
            print(f"Отклонено {n:02} • {out.strip().splitlines()[-1]}", flush=True)

        if run("docker","compose","ps","-aq",capture_output=True,check=True).stdout.strip():
            raise SystemExit("Для тестов нужен отдельный проект Docker Compose.")
        try:
            run("./lab", "up", check=True)
            if args.syntax or args.syntax_only:
                from test_syntax import verify_syntax
                verify_syntax(path, env)
            if args.syntax_only:
                return
            for n in range(1, 16):
                reject(n)
            # Correct-looking results with errors that a text-only comparison would miss.
            shutil.copy2(path / "solutions/04/ansible.cfg", path / "work/04/ansible.cfg")
            for n, before, after, reason in [
                (3, '"0755"', '"0700"', "Права app"),
                (4, "'^PORT='", "'PORT='", "DB_PORT"),
                (8, "notify: Активировать версию", "notify: Нет такого обработчика", "не завершил"),
            ]:
                ref = (path / f"solutions/{n:02}/main.yml").read_text()
                if before not in ref:
                    raise RuntimeError(f"Проверь тестовую замену в уроке {n:02}")
                (path / f"work/{n:02}/main.yml").write_text(ref.replace(before, after))
                reject(n, reason)
            # A correct play with the wrong source of the host-specific value.
            shutil.copy2(path / "solutions/11/main.yml", path / "work/11/main.yml")
            (path / "work/11/host_vars/green.yml").write_text("weight: 30\nregion: classroom\n")
            reject(11, "host_vars")
            if list((path / ".state/checks").glob("*.json")):
                raise RuntimeError("Незавершённое задание получило зачёт.")
            run("./lab", "test", check=True)
        finally:
            run("./lab", "down", check=True)


if __name__ == "__main__":
    main()
