"""Acceptance tests against real files, SSH nodes and HTTP endpoints."""
from pathlib import Path
import platform
import stat
from urllib.request import build_opener, ProxyHandler
from servers import inventory, remote, NODES


def expect(ok, explanation):
    if not ok:
        raise ValueError(explanation)


def equal(got, wanted, where):
    expect(got == wanted, f"{where}\n  ожидается {wanted!r}\n  получено  {got!r}")


def check(n, folder, report, alt=False):
    events = report["events"]
    targets = {"localhost"} if n <= 9 else set(NODES)
    equal(set(report["totals"]), targets, "Проверь hosts и inventory. Запущены не все нужные узлы.")

    def task(module, **attrs):
        found = [e for e in events if e["module"] == module and
                 all(e[k] == v for k,v in attrs.items())]
        expect({e["host"] for e in found} == targets,
               f"На каждой цели нужна успешная задача {module} {attrs or ''}.")
        return found

    def file(name, expected):
        path = folder / name
        expect(path.is_file(), f"Не найден {path}. Проверь dest, отступы и путь lab_dir.")
        equal(path.read_text(), expected, str(path))

    tag = "v7" if alt else "v1"
    if n == 1:
        expect(any(e["msg"] == "Привет, localhost!" for e in task("debug")), "Проверь msg и пробел после запятой.")
    if n == 2:
        task("copy")
        file("hello.txt", "hello ansible\n")
        equal(oct(stat.S_IMODE((folder / "hello.txt").stat().st_mode)), "0o600", "Права hello.txt")
    if n == 3:
        task("file")
        task("copy")
        file("app/config.env", f"VERSION={tag}\nPORT={9090 if alt else 8080}\n")
    if n == 4:
        task("lineinfile")
        file("service.env", f"NAME=tasks\nPORT={9090 if alt else 8080}\nLOG=info\n")
    if n == 5:
        task("copy",loop=True,condition=True)
        for app, port in ({"jobs":9001} if alt else {"api":8000,"web":8080}).items():
            file(app+".port",f"{port}\n")
        expect(not (folder/"mail.port").exists(),"mail отключён. Проверь when и тип enabled.")
    if n == 6:
        task("template")
        file("service.conf","version=v7\nserver=canary:8080\ndebug=on\n" if alt else
             "version=v1\nserver=blue:8080\nserver=green:8080\n")
    if n == 7:
        task("command",registered=True,changed=False)
        task("assert")
        file("kernel.txt", platform.system()+"\n")
    if n == 8:
        file("desired.txt",tag+"\n")
        file("active.txt",tag+"\n")
    if n == 9:
        task("template",role=True)
        file("banner.txt",("Release" if alt else "DevOps")+" @ localhost\n")
    if n == 10:
        task("ping")
        task("command", registered=True, changed=False)
    if n in (13,15):
        task("uri",registered=True)
        task("template",**({"role":True} if n == 15 else {}))
    if n == 14:
        for summary in report["totals"].values():
            equal(summary["rescued"], 0 if alt else 1, "Число обработанных ошибок")
    if n <= 9:
        return
    for node in NODES:
        def read(name):
            result = remote(node, "sh", "-c", 'if test -f "$1"; then cat "$1"; else echo MISSING; fi', "sh", name)
            expect(result != "MISSING", f"{node} • нет файла {name}. Проверь dest и пользователя.")
            return result
        if n == 10:
            equal(read("/home/student/node.txt"),f"{node}={node}",node)
        if n == 11:
            region = "test" if alt else "classroom"
            equal(read("/home/student/region.env"),f"REGION={region}\nWEIGHT={10 if node=='blue' else 30}",node)
        if n == 12:
            equal(read("/opt/ith-lab/policy.txt"),"read only",node)
            for path,mode in [("/opt/ith-lab","750"),("/opt/ith-lab/policy.txt","640")]:
                equal(remote(node,"stat","-c","%U:%G:%a",path),"root:student:"+mode,f"{node} {path}")
            task("file")
            task("copy")
            task("command",changed=False)
        if n == 14:
            equal(read("/home/student/verdict.txt"),"accepted" if alt else "rejected",node)
        if n in (13,15):
            port = inventory()[node]["http_port"]
            path = "status" if n == 13 else ""
            url = f"http://127.0.0.1:{port}/{path}"
            with build_opener(ProxyHandler({})).open(url,timeout=4) as response:
                body = response.read().decode().strip()
            equal(body, f"{node} {tag}" if n == 13 else f"<h1>{node} / {tag}</h1>",url)


ALTERNATE = {
    3: {"release":"v7","app_port":9090}, 4: {"app_port":9090},
    5: {"services":[{"name":"jobs","port":9001,"enabled":True},
                    {"name":"mail","port":25,"enabled":False}]},
    6: {"release":"v7","upstreams":["canary"],"debug_mode":True},
    8: {"release":"v7"}, 9: {"title":"Release"}, 11: {"region":"test"},
    13: {"release":"v7"},14: {"candidate":"stable"},15: {"release":"v7"}
}
