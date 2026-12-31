"""Loopback-only UI for the local AnsibleLab CLI."""
import argparse
import errno
import fcntl
from progress import passed, stamp, lesson_files, IDS
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import signal
import socket
import subprocess as sp
import tempfile
import threading
import time
from urllib.parse import urlsplit

from references import project_text, references, ssh_inventory
from servers import NODES


TOKEN = secrets.token_urlsafe(32)
LOCK = threading.RLock()
JOB = None
STATIC = Path("web/dist")
LESSONS = {f.stem: f for f in Path("lessons").glob("[0-9][0-9].md")}
FILES = {n: lesson_files(n) for n in LESSONS}
ACTIONS = {"run", "plan", "demo", "check", "up", "down"}
OUTPUTS = {"02":["hello.txt"], "03":["app/config.env"], "04":["service.env"],
           "05":["api.port","mail.port","web.port","jobs.port"],"06":["service.conf"],
           "07":["kernel.txt"],"08":["desired.txt","active.txt"],"09":["banner.txt"]}


NODE_FILES = {
    "10": ["/home/student/node.txt"],
    "11": ["/home/student/region.env"],
    "12": ["/opt/ith-lab/policy.txt"],
    "13": ["/etc/nginx/nginx.conf"],
    "14": ["/home/student/verdict.txt"],
    "15": ["/srv/www/index.html"],
}


class Invalid(Exception):
    pass


def require(test, message="Некорректный запрос"):
    if not test:
        raise Invalid(message)


def file_path(root, n, name):
    require(n in LESSONS and name in FILES[n])
    p = Path(root) / n / name
    require(p.resolve() == p.absolute() and p.is_file(), "Проверь путь к учебному файлу.")
    return p


def revision(files):
    return hashlib.sha256(json.dumps(files,sort_keys=True).encode()).hexdigest()


def read_files(root, n):
    return {f: file_path(root,n,f).read_text() for f in FILES[n]}


def save(n, data):
    current = read_files("work", n)
    files = data.get("files")
    require(isinstance(files,dict) and files.keys()==current.keys())
    require(all(isinstance(s,str) and len(s.encode()) <= 131072 for s in files.values()),
            "Размер каждого файла ограничен 128 КБ.")
    require(data.get("revision") == revision(current) or files==current,
            "Файл изменился в другом окне. Скопируй свои правки и обнови страницу.")
    for name, value in files.items():
        if current[name]!=value:
            path = file_path("work", n, name)
            with tempfile.NamedTemporaryFile(mode="w",dir=path.parent,delete=False) as tmp:
                tmp.write(value)
            os.replace(tmp.name,path)
    return revision(files)


def outputs(n):
    result = {}
    if n in NODE_FILES and ssh_inventory() is not None:
        for node in NODES:
            for path in NODE_FILES[n]:
                try:
                    output = sp.run(["docker", "compose", "exec", "-T", "--user", "student",
                                     node, "head", "-c", "32768", path], capture_output=True,
                                    text=True, errors="replace", timeout=4)
                    if output.returncode == 0:
                        result[f"{node} • {path}"] = output.stdout
                except (sp.TimeoutExpired, OSError):
                    break
    for kind in ("work","demo"):
        for filename in OUTPUTS.get(n,[]):
            path = Path("sandbox")/kind/n/filename
            if path.resolve()==path.absolute() and path.is_file() and path.stat().st_size<=32768:
                result[f"{kind}/{n}/{filename}"]=path.read_text(errors="replace")
    return result


def machines():
    inventory = ssh_inventory()
    if not inventory:
        return {}
    try:
        hosts=inventory["web"]["hosts"]
        for node in NODES:
            with socket.create_connection(("127.0.0.1",hosts[node]["ansible_port"]), timeout=.35):
                pass
        return {node:hosts[node]["http_port"] for node in NODES}
    except OSError:
        return {}


class Run:
    def __init__(self, action, n, params):
        self.id=secrets.token_hex(12)
        self.n=n
        self.action=action
        self.output=""
        self.code=None
        self.started=time.monotonic()
        args=["./lab",action]
        if action not in ("up","down"):
            args.append(n)
        if params:
            require(action in ("run","demo","plan") and isinstance(params,dict) and len(params)<=16)
            for key, value in params.items():
                require(re.fullmatch(r"[a-zA-Z_]\w*",key) and isinstance(value,str) and len(value)<=1000)
                args.extend(["-e",f"{key}={value}"])
        # A private, anonymous file per run. Never parse console text or reuse an earlier report.
        self.observations = {}
        env = dict(os.environ, PYTHONUNBUFFERED="1", ANSIBLE_NOCOLOR="1")
        channel = None
        if action == "run" and n in ("07", "10", "13", "14", "15"):
            channel = tempfile.TemporaryFile()
            env["LAB_OBSERVATIONS_FD"] = str(channel.fileno())
        try:
            self.proc=sp.Popen(args,stdin=sp.DEVNULL,stdout=sp.PIPE,stderr=sp.STDOUT,
                               env=env,pass_fds=(channel.fileno(),) if channel else (),
                               text=True,errors="replace",start_new_session=True)
        except OSError:
            if channel:
                channel.close()
            raise
        threading.Thread(target=self.collect,args=(channel,),daemon=True).start()

    def collect(self, channel):
        timer=threading.Timer(600 if self.action=="up" else 180,self.stop)
        timer.daemon=True
        timer.start()
        try:
            for line in self.proc.stdout:
                self.output=(self.output+line)[-150000:]
        finally:
            self.proc.stdout.close()
            code=self.proc.wait()
            timer.cancel()
            if channel:
                with channel:
                    if code == 0:
                        try:
                            channel.seek(0)
                            self.observations = json.loads(channel.read(16384))
                        except (OSError, ValueError):
                            pass  # A missing optional preview cannot fail a successful run.
            self.code=code

    def stop(self):
        if self.proc.poll() is None:
            try:
                os.killpg(self.proc.pid,signal.SIGTERM)
                self.proc.wait(timeout=3)
            except sp.TimeoutExpired:
                os.killpg(self.proc.pid,signal.SIGKILL)
            except ProcessLookupError:
                pass

    def snapshot(self):
        result = dict(id=self.id,lesson=self.n,action=self.action,output=self.output,code=self.code)
        if self.action == "run" and result["code"] == 0:
            result["observations"] = self.observations
        return result


def api(path, data):
    global JOB
    n=data.get("lesson")
    if path=="state":
        done=passed()
        completed=max(stamp(i).stat().st_mtime for i in done) if len(done)==len(IDS) else None
        return dict(passed=done,completed=completed,hosts=machines(),
                    running=JOB.snapshot() if JOB and JOB.code is None else None)
    if path=="job" or path=="stop":
        require(JOB and JOB.id==data.get("id"),"Этот запуск уже завершён.")
        if path=="stop":
            JOB.stop()
        return JOB.snapshot()
    if path=="guide":
        return {"text":Path("GUIDE.md").read_text(),"inventory":project_text(Path("inventory.yml")) or ""}
    require(n in LESSONS)
    if path=="references":
        return references(n)
    has_solution=all((Path("solutions")/n/f).is_file() for f in FILES[n])
    if path=="lesson":
        files=read_files("work",n)
        return dict(text=LESSONS[n].read_text(),files=files,revision=revision(files),
                    original=read_files("starters",n),hasSolution=has_solution,
                    outputs=outputs(n),references=references(n))
    if path=="solution":
        require(has_solution, "В этой копии проекта нет решения для урока.")
        return read_files("solutions",n)
    if path=="outputs":
        return outputs(n)
    with LOCK:
        require(not JOB or JOB.code is not None, "Дождись завершения текущего запуска.")
        if path=="save":
            return dict(revision=save(n,data),passed=passed())
        require(path=="start" and (data.get("action") in ACTIONS or
                                   (data.get("action")=="config" and n=="04")))
        require(data.get("revision")==revision(read_files("work",n)), "Файлы изменились на диске. Обнови страницу перед запуском.")
        if data["action"]=="demo":
            require(has_solution)
        JOB=Run(data["action"],n,data.get("params"))
        return JOB.snapshot()


class App(BaseHTTPRequestHandler):
    def allowed(self):
        return self.headers.get("Host")==self.server.local_host

    def send(self,status,body,mime="application/json; charset=utf-8"):
        if not isinstance(body,bytes):
            body=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type",mime)
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self.allowed():
            return self.send(403,{})
        path=urlsplit(self.path).path
        if path=="/":
            return self.send(200,Path("web/index.html").read_text().replace("{{TOKEN}}",TOKEN).encode(),"text/html; charset=utf-8")
        if re.fullmatch(r"/[\w.-]+\.(?:css|js|woff2|svg)",path):
            f=STATIC/path[1:]
            if f.is_file() and not f.is_symlink():
                return self.send(200,f.read_bytes(),mimetypes.guess_type(str(f))[0] or "application/octet-stream")
        self.send(404,{})

    def do_POST(self):
        if (not self.allowed() or self.headers.get("Origin")!="http://"+self.server.local_host
            or self.headers.get("X-Lab-Token")!=TOKEN or not self.path.startswith("/api/")):
            return self.send(403,{"error":"Обнови страницу для подключения к тренажёру."})
        try:
            length=int(self.headers.get("Content-Length","0"))
            require(0<length<=1048576)
            data=json.loads(self.rfile.read(length))
            require(isinstance(data,dict))
            self.send(200,api(self.path[5:],data))
        except (Invalid,TypeError,ValueError,KeyError,OSError) as exc:
            self.send(400,{"error":str(exc)})

    def log_message(self,*args):
        pass


def acquire(lock):
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return True
    except BlockingIOError:
        return False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", default=8765, type=int)
    parser.add_argument("--stop", action="store_true")
    args = parser.parse_args()
    port = args.port
    if not 1 <= port <= 65535:
        parser.error("Нужен порт от 1 до 65535.")
    state = Path(".state")
    state.mkdir(mode=0o700, exist_ok=True)
    stop = state / f"web-{port}.stop"
    command = "./lab stop" + (f" --port {port}" if port != 8765 else "")
    # A lock identifies a running server in this checkout, even after a crash.
    # Never signal an unknown process just because it owns the requested port.
    with (state / f"web-{port}.lock").open("a") as lock:
        idle = acquire(lock)
        if args.stop:
            if idle:
                print(f"В этой папке AnsibleLab на порту {port} не запущен.")
                return
            stop.touch()
            for _ in range(120):
                if acquire(lock):
                    print(f"AnsibleLab остановлен. Порт {port} освобождён.")
                    return
                time.sleep(.05)
            raise SystemExit("Запрос на остановку отправлен. Сервер ещё завершает работу.")
        if not idle:
            print(f"AnsibleLab уже запущен на http://127.0.0.1:{port}/\nДля остановки выполни {command}")
            return
        stop.unlink(missing_ok=True)
        try:
            server = ThreadingHTTPServer(("127.0.0.1", port), App)
        except OSError as exc:
            if exc.errno != errno.EADDRINUSE:
                raise
            other = 8770 if port != 8770 else 8771
            raise SystemExit(f"Порт {port} занят. Попробуй ./lab web --port {other}") from None
        with server:
            server.local_host = f"127.0.0.1:{port}"
            server.timeout = .5
            print(f"AnsibleLab  http://{server.local_host}/   •   Ctrl+C или {command} для остановки", flush=True)
            try:
                while not stop.exists():
                    server.handle_request()
            except KeyboardInterrupt:
                pass
            finally:
                if JOB:
                    JOB.stop()
                stop.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
