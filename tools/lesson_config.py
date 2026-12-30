"""Use the two INI settings taught in lesson 04 for that invocation only."""
from configparser import ConfigParser, Error as IniError
from contextlib import contextmanager
import json
import os
from pathlib import Path
import subprocess
import tempfile

from checks import expect


def read_settings(source):
    expect(source.resolve() == source.absolute() and source.is_file(), f"Проверь файл {source}.")
    cfg = ConfigParser(interpolation=None, delimiters=("=",), inline_comment_prefixes=(";",))
    try:
        cfg.read_string(source.read_text(), source=str(source))
    except IniError as exc:
        line = getattr(exc, "lineno", None)
        where = f", строка {line}" if line else ""
        raise ValueError(f"{source}{where}. Проверь заголовки [секция], записи имя = значение и повторы.") from exc

    # Never load arbitrary plugin paths, inventory or connection options from the editor.
    allowed = {"defaults": "forks", "diff": "always"}
    expect(not cfg.defaults(), "ansible.cfg: используй [defaults] в нижнем регистре.")
    for section in cfg.sections():
        expect(section in allowed, f"ansible.cfg: вместо [{section}] выбери [defaults] или [diff].")
        for key in cfg[section]:
            expect(key == allowed[section],
                   f"ansible.cfg: проверь {key}. В [defaults] доступен forks, в [diff] — always.")
    forks = cfg.get("defaults", "forks", fallback=None)
    if forks is not None:
        expect(forks in {str(i) for i in range(1, 11)}, "ansible.cfg: forks должен быть целым числом от 1 до 10.")
    always = cfg.get("diff", "always", fallback=None)
    if always is not None:
        expect(always.lower() in ("true", "false"), "ansible.cfg: для always укажи True или False.")
    return cfg


@contextmanager
def lesson_env(n, root, *, grading=False):
    if n != 4:
        yield os.environ
        return
    source = root / "ansible.cfg"
    settings = read_settings(source)
    with tempfile.TemporaryDirectory(dir=".state") as directory:
        # Pin the validated settings for all runs of a check, even if the editor changes.
        config = Path(directory).resolve() / "ansible.cfg"
        with config.open("w") as stream:
            settings.write(stream)
        env = dict(os.environ, ANSIBLE_CONFIG=str(config),
                   ANSIBLE_CALLBACK_PLUGINS=str(Path("tools/plugins").resolve()),
                   ANSIBLE_CALLBACKS_ENABLED="lab_report", ANSIBLE_STDOUT_CALLBACK="default")
        for key in ("ANSIBLE_FORKS", "ANSIBLE_DIFF_ALWAYS"):
            env.pop(key, None)
        raw = subprocess.check_output(["ansible-config", "dump", "--type", "base", "--format", "json"],
                                      env=env, text=True)
        effective = {row["name"]: row["value"] for row in json.loads(raw) if "name" in row}
        expect({"DEFAULT_FORKS", "DIFF_ALWAYS"} <= effective.keys(),
               "ansible-config не вернул forks или always. Проверь версию Ansible через ./lab doctor.")
        forks, always = effective["DEFAULT_FORKS"], effective["DIFF_ALWAYS"]
        print(f"{source}\nforks = {forks}    always = {always}", flush=True)
        if grading:
            expect(settings.has_option("defaults", "forks") and forks == 2,
                   "ansible.cfg: в [defaults] задай лимит в два процесса.")
            expect(settings.has_option("diff", "always") and always is True,
                   "ansible.cfg: включи показ разницы в секции [diff].")
        yield env
