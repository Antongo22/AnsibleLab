"""Integration checks with a temporary copy. No HTTP, Docker or student data required."""
import os
from pathlib import Path
import tempfile
import shutil
import time
import unittest

import webapp as web
import progress


class TestUI(unittest.TestCase):
    def setUp(self):
        previous=Path.cwd()
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir,previous)
        path=Path(tmp.name)
        for folder in ("tools","lessons","starters","infra"):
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

    def test_allowed(self):
        for i in range(1,16):
            n=f"{i:02}"
            info=web.api("lesson",{"lesson":n})
            self.assertEqual(info["original"],info["files"])
            self.assertIsNone(info["answer"])
        with self.assertRaises(web.Invalid):
            web.api("lesson",{"lesson":"../"})
        with self.assertRaises(web.Invalid):
            web.api("start",{"lesson":"15","action":"test"})
        with self.assertRaises(web.Invalid):
            web.api("save",{"lesson":"15","files":{"../test":"test"}})

    def test_real_ansible(self):
        info=web.api("lesson",{"lesson":"01"})
        self.assertIn("Здесь будет имя узла",self.launch(info,"run")["output"])
        self.assertNotEqual(self.launch(info,"check")["code"],0)
        with self.assertRaises(web.Invalid):
            self.launch(info,"demo")
        corrected=info["files"]["main.yml"]+"\n# Черновик\n"
        edit=dict(lesson="01",files={"main.yml":corrected},revision=info["revision"])
        saved=web.api("save",edit)
        with self.assertRaises(web.Invalid):
            web.api("save",dict(edit,files=info["original"]))
        progress.record("01",progress.snapshot("01"))
        self.assertEqual(web.passed(),["01"])
        web.api("save",dict(lesson="01",files=info["original"],revision=saved["revision"]))
        self.assertEqual(web.passed(),[])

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
