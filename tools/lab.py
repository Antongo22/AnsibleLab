from pathlib import Path
import argparse
import difflib
import json
import os
import shutil
import subprocess as sp
import sys
import tempfile
import yaml
import servers
import progress
from checks import check, expect, ALTERNATE
from lesson_config import lesson_env

state = Path(".state")
state.mkdir(mode=0o700,exist_ok=True)
lessons = sorted(Path("lessons").glob("*.md"))



def play(n, path, folder, env, extra=None, *, action="run"):
    folder.mkdir(parents=True, exist_ok=True)
    if n == 4 and not (folder/"service.env").exists():
        (folder/"service.env").write_text("NAME=tasks\nPORT=3000\nLOG=info\n")
    targets = "localhost" if n < 10 else "web"
    inv = "inventory.yml" if n < 10 else str(servers.INVENTORY)
    if n >= 10:
        servers.inventory()
    args = ["ansible-playbook","-i",inv,"--limit",targets,str(path)]
    if action == "plan":
        args += ["--check","--diff"]
    elif action == "config":
        args += ["--check"]  # Let [diff] always decide whether to print the diff.
    capture = action in ("check", "config")
    args += ["-e",json.dumps(dict(extra or {}, lab_dir=str(folder.resolve())))]
    with tempfile.TemporaryDirectory(dir=state) as d:
        report = Path(d).resolve()/"report.json"
        result = sp.run(args,env=dict(env,LAB_REPORT=str(report)),
                        stdout=sp.PIPE if capture else None,stderr=sp.STDOUT if capture else None,text=True)
        if result.returncode or not report.exists():
            if capture:
                print(result.stdout)
            raise ValueError("Ansible не завершил сценарий. Найди первую ошибку выше. Для SSH проверь ./lab up")
        data = json.loads(report.read_text())
        expect(data["totals"],"Плейбук не затронул ни одного узла. Проверь hosts.")
        if action == "config":
            # Show only the changed lines from Ansible's own diff and the real recap.
            for line in result.stdout.splitlines():
                if line.startswith(("-LOG=", "+LOG=")):
                    print(line)
            print(f"changed={data['totals']['localhost']['changed']}   •   прогноз без записи")
        return data


def verify(n, file):
    doc = yaml.safe_load(file.read_text())
    expect(isinstance(doc,list) and doc and isinstance(doc[0],dict),"Playbook начинается со списка. Проверь первый дефис.")
    if n in (1, 8, 12):
        tasks = doc[0].get("tasks")
        expect(isinstance(tasks, list) and all(isinstance(t, dict) for t in tasks),
               "В первом play под tasks нужен список задач. Проверь дефисы и отступы.")
    if n == 1:
        expect("inventory_hostname" in str(tasks),"Подставь inventory_hostname вместо готового имени.")
    if n == 8:
        expect(doc[0].get("handlers") and any(t.get("notify") for t in tasks),
               "Свяжи задачу с обработчиком через notify.")
    if n == 11:
        def variables(name):
            values = yaml.safe_load((file.parent / name).read_text())
            expect(isinstance(values, dict), f"В {name} нужен словарь переменных.")
            return values
        group = variables("group_vars/web.yml")
        host = variables("host_vars/green.yml")
        expect(group.get("region") == "classroom" and str(group.get("weight")) == "10",
               "Сохрани исходные настройки в group_vars/web.yml.")
        expect(str(host.get("weight")) == "30" and "region" not in host,
               "Проверь вес в host_vars/green.yml. Регион должен прийти из группы.")
    if n == 12:
        expect(any(task.get("become",doc[0].get("become")) for task in tasks),
               "Для системной папки нужен become.")
    if n == 15:
        expect(str(doc[0].get("serial"))=="1" and doc[0].get("any_errors_fatal") is True,
               "Укажи serial: 1 и any_errors_fatal: true в play.")
    with lesson_env(n, file.parent, grading=True) as env, tempfile.TemporaryDirectory(dir=state) as temp:
        folder = Path(temp)
        def run(label, alt=False, repeat=False):
            print("  → "+label,flush=True)
            data = play(n,file,folder,env,ALTERNATE[n] if alt else {},action="check")
            check(n,folder,data,alt)
            if n == 8:
                ran = any(event["handler"] and event["module"] == "copy" for event in data["events"])
                expect(ran == (not repeat), "Обработчик copy должен запускаться только при изменении версии.")
            return data
        run("Применяю настройки и проверяю результат")
        again = run("Повторяю без изменения входных данных", repeat=True)
        dirty = [e["module"] for e in again["events"] if e["changed"]]
        expect(not dirty, "Повтор изменил состояние. Проверь задачи " + ", ".join(dirty))
        if n in ALTERNATE:
            if n == 4:
                with (folder/"service.env").open("a") as service:
                    service.write("DB_PORT=5432\n")
            run("Меняю входные данные " + json.dumps(ALTERNATE[n],ensure_ascii=False), True)
            if n in (11,13,14,15):
                run("Возвращаю исходные параметры на учебных серверах")
    print(f"✓ Урок {n:02} пройден. Повторный запуск без изменений.")


def main():
    parser = argparse.ArgumentParser(description="AnsibleLab • учебная мастерская")
    parser.add_argument("action",nargs="?",default="list",choices="list learn hint run plan config check demo diff up down status ssh ansible doctor test".split())
    parser.add_argument("number",nargs="?")
    parser.add_argument("-e",action="append",default=[],metavar="name=value")
    if sys.argv[1:2] == ["ansible"]:
        servers.inventory()
        return sp.call(["ansible","-i",str(servers.INVENTORY),*sys.argv[2:]])
    args = parser.parse_args()
    action = args.action
    if action in ("demo", "diff", "test"):
        expect(Path("solutions").is_dir(), "Эталонов в этой копии нет. Используй ./lab hint N")
    if action == "list":
        passed = progress.passed()
        print(f"AnsibleLab   {len(passed)}/{len(lessons)}\n")
        for lesson in lessons:
            i = lesson.stem
            if i in ("01","10"):
                print("  На этом компьютере" if i=="01" else "\n  Два Linux-сервера • ./lab up")
            print("  "+("✓" if i in passed else "·")+"  "+lesson.read_text().splitlines()[0][2:])
        print("\n./lab learn 1   →   work/01/main.yml   →   ./lab run 1   →   ./lab check 1")
        return
    if action=="doctor":
        print("Python",sys.version.split()[0])
        print(sp.check_output(["ansible-playbook","--version"],text=True).splitlines()[0])
        print("Docker",shutil.which("docker") or "понадобится с урока 10")
        return
    if action in ("up","down","status"):
        return getattr(servers,action)()
    if action=="ssh":
        node = args.number
        expect(node in servers.NODES,"Используй ./lab ssh blue или ./lab ssh green")
        return sp.call(["ssh","-i",str(servers.KEY),"-o","IdentitiesOnly=yes","-o","StrictHostKeyChecking=yes",
                        "-o","UserKnownHostsFile=.state/known_hosts","-p",str(servers.inventory()[node]["ansible_port"]),"student@127.0.0.1"])
    if action=="test":
        for i in range(1,16):
            print("Эталон",i,flush=True)
            verify(i,Path("solutions")/f"{i:02}"/"main.yml")
        return
    expect(args.number and args.number.isdigit() and 1<=int(args.number)<=15,"Нужен номер урока от 1 до 15. Пример: ./lab run 1")
    n=int(args.number)
    id=f"{n:02}"
    student=Path("work")/id
    answer=Path("solutions")/id
    if action in ("learn","hint"):
        lesson=(Path("lessons")/(id+".md")).read_text().split("## Подсказка")
        print(lesson[0] if action=="learn" else lesson[1])
    elif action=="diff":
        for f in sorted(answer.rglob("*")):
            if f.is_file():
                w=student/f.relative_to(answer)
                print("".join(difflib.unified_diff(w.read_text().splitlines(True) if w.exists() else [],
                           f.read_text().splitlines(True),str(w),str(f))),end="")
    elif action=="config":
        expect(n == 4 and not args.e, "Для опыта используй ./lab config 4 без дополнительных параметров.")
        with lesson_env(n, student) as env, tempfile.TemporaryDirectory(dir=state) as temp:
            env = dict(env, ANSIBLE_NOCOLOR="1")
            play(n,Path("tools/config_demo.yml"),Path(temp),env,action="config")
    elif action=="check":
        files = progress.snapshot(id)
        progress.stamp(id).unlink(missing_ok=True)
        verify(n,student/"main.yml")
        expect(files == progress.snapshot(id), "Файлы изменились. Повтори проверку.")
        progress.record(id, files)
        print(f"Дальше → ./lab learn {n+1}" if n<15 else "Итоги курса → ./lab web → скриншот с результатом 15/15")
    else:
        extra={}
        for pair in args.e:
            key,sep,val=pair.partition("=")
            expect(sep and key.isidentifier(),"Передай -e имя=значение")
            extra[key]=yaml.safe_load(val)
        root=answer if action=="demo" else student
        folder=Path("sandbox")/("demo" if action=="demo" else "work")/id
        print(f"{root}/main.yml   →   {folder if n<=9 else 'blue + green'}",flush=True)
        fd = os.environ.pop("LAB_OBSERVATIONS_FD", None) if action == "run" else None
        with lesson_env(n, root) as env:
            if fd:
                env = dict(env, LAB_OBSERVE=id)
            data = play(n,root/"main.yml",folder,env,extra,action=action)
        if fd:
            with os.fdopen(int(fd), "w") as channel:
                json.dump(data.get("observations", {}), channel)


if __name__=="__main__":
    try:
        sys.exit(main())
    except (ValueError,OSError,sp.CalledProcessError,yaml.YAMLError) as exc:
        print(f"\n✗ {exc}",file=sys.stderr)
        sys.exit(1)
