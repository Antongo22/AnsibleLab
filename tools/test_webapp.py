"""Integration checks with a temporary copy. No HTTP, Docker or student data required."""
import os
from pathlib import Path
from types import SimpleNamespace
import tempfile
import shutil
import time
import unittest
from unittest.mock import patch

import yaml

import webapp as web
import progress
from plugins.lab_report import observe


class TestUI(unittest.TestCase):
    def setUp(self):
        previous=Path.cwd()
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir,previous)
        path=Path(tmp.name)
        for folder in ("tools","lessons","starters","solutions","infra"):
            shutil.copytree(folder,path/folder)
        shutil.copytree("starters",path/"work")
        for file in ("ansible.cfg","lab","compose.yaml","inventory.yml","GUIDE.md"):
            shutil.copy2(file,path/file)
        (path/".venv").symlink_to(previous/".venv")
        (path/".state").mkdir()
        os.chdir(path)

    def launch(self,info,action,n="01",params=None):
        data=web.api('start',dict(lesson=n,action=action,revision=info["revision"],params=params))
        for _ in range(600):
            if data["code"] is not None:
                return data
            time.sleep(.10)
            data=web.api('job',{"id":data["id"]})
        web.JOB.stop()
        self.fail('Ansible timed out')

    def test_solutions_on_request(self):
        for i in range(1,16):
            n=f"{i:02}"
            info=web.api("lesson",{"lesson":n})
            self.assertEqual(info["original"],info["files"])
            self.assertTrue(info["hasSolution"], n)
            self.assertNotIn("answer",info)
            answer=web.api("solution",{"lesson":n})
            self.assertEqual(answer.keys(),info["files"].keys())
            self.assertNotEqual(answer,info["files"])
            for name,text in answer.items():
                self.assertEqual(text,(Path("solutions")/n/name).read_text())
            self.assertEqual(web.api("lesson",{"lesson":n})["files"],info["files"])
        self.assertEqual(web.passed(),[])

    def test_missing_solution(self):
        Path("solutions/06/templates/service.j2").unlink()
        info=web.api("lesson",{"lesson":"06"})
        self.assertFalse(info["hasSolution"])
        self.assertEqual(info["files"],info["original"])
        with self.assertRaises(web.Invalid):
            web.api("solution",{"lesson":"06"})
        with self.assertRaises(web.Invalid):
            self.launch(info,"demo","06")

    def test_read_only_references(self):
        for n in progress.IDS:
            with self.subTest(lesson=n):
                info = web.api("lesson", {"lesson": n})
                refs = info["references"]
                expected = ["inventory.yml", "tools/config_demo.yml" if n == "04" else "ansible.cfg"]
                if int(n) >= 10:
                    expected = [".state/hosts.yml", "ansible.cfg", "compose.yaml"]
                self.assertEqual(list(refs), expected)
                self.assertEqual(refs, web.api("references", {"lesson": n}))
                self.assertTrue(refs.keys().isdisjoint(info["files"]))
                self.assertEqual(info["revision"], web.revision(info["files"]))
                for name, item in refs.items():
                    self.assertTrue(item["description"])
                    if name == ".state/hosts.yml":
                        self.assertTrue(item["preview"])
                        self.assertEqual(yaml.safe_load(item["text"]),
                                         {"web": {"hosts": {"blue": {}, "green": {}}}})
                    else:
                        self.assertFalse(item["preview"])
                        self.assertEqual(item["text"], Path(name).read_text())
                    changed = {**info["files"], name: "not editable"}
                    with self.assertRaises(web.Invalid):
                        web.api("save", dict(lesson=n, revision=info["revision"], files=changed))
                self.assertEqual(web.api("references", {"lesson": n}), refs)

    def test_ssh_reference_refresh(self):
        before = web.api("lesson", {"lesson": "10"})
        progress.record("10", progress.snapshot("10"))
        path = Path(".state/hosts.yml")
        key = Path(".state/id_ed25519")
        key.write_text("hidden-value")
        nodes = {"blue": {"ansible_port": 43210, "http_port": 43211},
                 "green": {"ansible_port": 43212, "http_port": 43213}}
        settings = {"ansible_host": "127.0.0.1", "ansible_user": "student",
                    "ansible_ssh_private_key_file": str(key.absolute()),
                    "ansible_password": "hidden-value"}
        nodes["blue"]["ansible_password"] = "hidden-value"
        path.write_text(yaml.safe_dump({"web": {"hosts": nodes, "vars": settings},
                                        "private": "hidden-value"}))
        with patch.object(web, "outputs", return_value={}):
            after = web.api("lesson", {"lesson": "10"})
        self.assertEqual(before["revision"], after["revision"])
        self.assertEqual(web.passed(), ["10"])
        self.assertNotIn("hidden-value", str(after))
        item = after["references"][".state/hosts.yml"]
        self.assertFalse(item["preview"])
        actual = yaml.safe_load(item["text"])["web"]
        self.assertEqual(actual["hosts"]["blue"], {"ansible_port": 43210, "http_port": 43211})
        self.assertEqual(actual["hosts"]["green"], nodes["green"])
        self.assertEqual(actual["vars"], {"ansible_host": "127.0.0.1", "ansible_user": "student",
                                          "ansible_ssh_private_key_file": ".state/id_ed25519"})
        path.write_text(path.read_text().replace("43210", "54321"))
        refreshed = web.api("references", {"lesson": "10"})[".state/hosts.yml"]
        self.assertIn("ansible_port: 54321", refreshed["text"])
        path.unlink()
        self.assertEqual(web.api("references", {"lesson": "10"}), before["references"])
        self.assertEqual(web.passed(), ["10"])

    def test_missing_or_untrusted_reference(self):
        with self.assertRaises(web.Invalid):
            web.api("references", {"lesson": "../"})
        Path("compose.yaml").unlink()
        Path("ansible.cfg").unlink()
        Path("ansible.cfg").symlink_to("solutions/04/ansible.cfg")
        path = Path(".state/hosts.yml")
        for broken in ("", "web: [", "web: {}", "web: {hosts: {blue: {ansible_port: 88888}}}"):
            path.write_text(broken)
            self.assertTrue(web.api("references", {"lesson": "10"})[str(path)]["preview"])
            self.assertEqual(web.machines(), {})
        path.unlink()
        path.symlink_to("../solutions/10/main.yml")
        self.assertIsNone(web.project_text(path))
        refs = web.api("lesson", {"lesson": "10"})["references"]
        self.assertEqual(list(refs), [str(path)])
        self.assertTrue(refs[str(path)]["preview"])

    def test_allowed(self):
        with self.assertRaises(web.Invalid):
            web.api("lesson",{"lesson":"../"})
        with self.assertRaises(web.Invalid):
            web.api("solution",{"lesson":"../"})
        with self.assertRaises(web.Invalid):
            web.api("start",{"lesson":"15","action":"test"})
        with self.assertRaises(web.Invalid):
            web.api("save",{"lesson":"15","files":{"../test":"test"}})
        with self.assertRaises(web.Invalid):
            self.launch(web.api("lesson",{"lesson":"01"}),"config")

    def test_real_ansible(self):
        info=web.api("lesson",{"lesson":"01"})
        self.assertIn("Здесь будет имя узла",self.launch(info,"run")["output"])
        self.assertNotEqual(self.launch(info,"check")["code"],0)
        example=self.launch(info,"demo")
        self.assertEqual(example["code"],0,example["output"])
        self.assertNotIn("observations",example)
        self.assertIn("Привет, localhost!",example["output"])
        self.assertEqual(web.api("lesson",{"lesson":"01"})["files"],info["files"])
        self.assertEqual(web.passed(),[])
        corrected=info["files"]["main.yml"]+"\n# Черновик\n"
        edit=dict(lesson="01",files={"main.yml":corrected},revision=info["revision"])
        saved=web.api("save",edit)
        with self.assertRaises(web.Invalid):
            web.api("save",dict(edit,files=info["original"]))
        solution=web.api("solution",{"lesson":"01"})
        saved=web.api("save",dict(lesson="01",files=solution,revision=saved["revision"]))
        self.assertEqual(web.passed(),[])
        checked=self.launch(saved,"check")
        self.assertEqual(checked["code"],0,checked["output"])
        self.assertNotIn("observations",checked)
        self.assertEqual(web.passed(),["01"])
        web.api("save",dict(lesson="01",files=info["original"],revision=saved["revision"]))
        self.assertEqual(web.passed(),[])

    def test_run_observations(self):
        lesson = web.api("lesson", {"lesson":"07"})
        code = """- hosts: localhost
  gather_facts: true
  tasks:
    - ansible.builtin.command: uname -s
      register: actual_kernel
    - ansible.builtin.command: uname -s
      register: hidden
      no_log: true
    - ansible.builtin.command: echo private
      register: other
"""
        def save(text):
            lesson.update(web.api("save", dict(lesson="07", files={"main.yml": text}, revision=lesson["revision"])))
        save(code)
        job = self.launch(lesson, "run", "07")
        self.assertEqual(job["code"], 0, job["output"])
        system = os.uname().sysname
        self.assertEqual(job["observations"], {"localhost": {
            "ansible_facts.system": system, "actual_kernel.stdout": system, "actual_kernel.rc": 0}})
        self.assertNotIn("actual_kernel.stdout", job["output"])
        self.assertNotIn("observations", self.launch(lesson, "plan", "07"))
        save(code+"    - ansible.builtin.fail:\n")
        failed = self.launch(lesson, "run", "07")
        self.assertNotEqual(failed["code"], 0)
        self.assertNotIn("observations", failed)
        self.assertEqual(web.passed(), [])

    def test_observation_allowlist(self):
        row = {}
        task = SimpleNamespace(action="ansible.builtin.command", register="machine", loop=None, no_log=False)
        observe(row, "10", task, {"cmd":["hostname"], "stdout":"blue"})
        self.assertEqual(row, {"machine.stdout":"blue"})
        observe(row, "10", task, {"cmd":["hostname"], "stdout":"private"})
        self.assertEqual(row, {})
        task.register = {"proc":"_task.polymorphic_result"}
        observe(row, "13", task, {"cmd":["pgrep","-x","nginx"], "rc":1, "stdout":"private"})
        self.assertEqual(row, {"proc.rc":1})
        task.action, task.register = "uri", "http"
        data = {"url":"http://127.0.0.1:8080/status", "status":200, "content":"green v2\n"}
        observe(row, "13", task, data)
        self.assertEqual(row["http.content"], "green v2\n")
        observe(row, "13", task, dict(data, content="private"))
        self.assertEqual(row, {"proc.rc":1, "http.status":200})
        observe(row, "13", task, dict(data, _ansible_no_log=True))
        self.assertEqual(row, {"proc.rc":1})
        task.action, task.register, task.args = "set_fact", None, {"verdict":"rejected"}
        observe(row, "14", task, {"ansible_facts":{"verdict":"rejected", "other":"private"}})
        self.assertEqual(row, {"proc.rc":1, "verdict":"rejected"})
        task.no_log = True
        observe(row, "14", task, {"ansible_facts":{"verdict":"accepted"}})
        self.assertNotIn("verdict", row)

    def test_config_experiment(self):
        lesson = web.api("lesson", {"lesson":"04"})
        self.assertEqual(set(lesson["files"]), {"ansible.cfg", "main.yml"})
        before = self.launch(lesson, "config", "04")
        self.assertEqual(before["code"], 0, before["output"])
        self.assertIn("forks = 5", before["output"])
        self.assertIn("always = False", before["output"])
        self.assertNotIn("+LOG=debug", before["output"])
        service = Path("sandbox/work/04/service.env")
        self.assertFalse(service.exists())
        # The demo uses its own config even while the student's diff is off.
        demo = self.launch(lesson, "demo", "04")
        self.assertEqual(demo["code"], 0, demo["output"])
        self.assertIn("+PORT=8080", demo["output"])
        service.parent.mkdir(parents=True, exist_ok=True)
        service.write_text("LOG=keep\n")
        files = dict(lesson["files"])
        files["ansible.cfg"] = "[defaults]\nforks = 3\n[diff]\nalways = True\n"
        saved = web.api("save", dict(lesson="04", files=files, revision=lesson["revision"]))
        after = self.launch(saved, "config", "04")
        self.assertEqual(after["code"], 0, after["output"])
        for line in ("forks = 3", "always = True", "-LOG=info", "+LOG=debug"):
            self.assertIn(line, after["output"])
        self.assertEqual(service.read_text(), "LOG=keep\n")
        self.assertEqual(web.passed(), [])

    def test_config_validation_and_credit(self):
        files = web.api("solution", {"lesson":"04"})

        def save_config(text):
            info = web.api("lesson", {"lesson":"04"})
            files["ansible.cfg"] = text
            return web.api("save", dict(lesson="04", files=files, revision=info["revision"]))

        for bad in ("forks = 2", "[defaults]\ninventory = other.yml", "[defaults]\nforks = 0",
                    "[defaults]\nforks = 11", "[diff]\nalways = maybe"):
            with self.subTest(config=bad):
                result = self.launch(save_config(bad), "config", "04")
                self.assertNotEqual(result["code"], 0, result["output"])
                self.assertNotIn("Traceback", result["output"])
        correct = "[defaults]\nforks = 2\n[diff]\nalways = True\n"
        for bad in (correct.replace("2", "3"), "[defaults]\nforks = 2\n"):
            self.assertNotEqual(self.launch(save_config(bad), "check", "04")["code"], 0)
            self.assertEqual(web.passed(), [])
        off = correct.replace("True", "False")
        plain = self.launch(save_config(off), "run", "04", {"app_port":"9090"})
        self.assertEqual(plain["code"], 0, plain["output"])
        self.assertNotIn("+PORT=9090", plain["output"])
        saved = save_config(correct)
        run = self.launch(saved, "run", "04")
        self.assertEqual(run["code"], 0, run["output"])
        self.assertIn("-PORT=9090", run["output"])
        self.assertIn("+PORT=8080", run["output"])
        self.assertEqual(web.passed(), [])
        checked = self.launch(saved, "check", "04")
        self.assertEqual(checked["code"], 0, checked["output"])
        self.assertEqual(web.passed(), ["04"])
        save_config(off)
        self.assertEqual(web.passed(), [])

    def test_completion_requires_current_files(self):
        for n in progress.IDS[:-1]:
            progress.record(n,progress.snapshot(n))
        self.assertIsNone(web.api("state",{})["completed"])
        progress.record("15",progress.snapshot("15"))
        self.assertIsNotNone(web.api("state",{})["completed"])
        Path("work/15/roles/site/templates/index.html.j2").write_text("update")
        self.assertEqual(len(web.passed()),14)
        self.assertIsNone(web.api("state",{})["completed"])

if __name__=="__main__":
    unittest.main()
