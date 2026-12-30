"""Run the lecture examples with temporary inventory data and a dummy Vault password."""
from pathlib import Path
import json
import os
import secrets
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
INTRO = ROOT / "examples/intro"


class TestIntro(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.directory = Path(temp.name) / "intro"
        shutil.copytree(INTRO, self.directory, ignore=shutil.ignore_patterns(
            ".ansible", "collections", "out", "label.txt", "notice.txt", "secrets.yml"))
        self.env = dict(os.environ, PATH=str(ROOT/".venv/bin")+os.pathsep+os.environ["PATH"],
                        ANSIBLE_HOME=str(self.directory/".ansible"),
                        ANSIBLE_CONFIG=str(self.directory/"ansible.cfg"),
                        ANSIBLE_NOCOLOR="1", PYTHONWARNINGS="ignore:DSA is deprecated")

    def cmd(self, *args, success=True):
        p = subprocess.run(args, cwd=self.directory, env=self.env, text=True,
                           capture_output=True, stdin=subprocess.DEVNULL, timeout=60)
        self.assertEqual(p.returncode == 0, success, p.stderr + p.stdout)
        return p.stdout

    def play(self, *args, **kwargs):
        return self.cmd("ansible-playbook", *args, **kwargs)

    def test_release(self):
        self.assertIn("Версия v1", self.play("screen.yml"))
        self.assertIn("Версия v2", self.play("screen.yml", "-e", "release=v2"))
        self.assertIn("Версия v1", self.play("screen.yml"))
        self.assertIn("changed=1", self.play("notice.yml"))
        self.assertIn("changed=0", self.play("notice.yml"))
        notice = self.directory / "notice.txt"
        self.assertEqual(notice.read_text(), "service=api\nrelease=v1\n")
        self.assertEqual(notice.stat().st_mode & 0o777, 0o644)

    def test_slide_examples(self):
        # The YAML practice slide moves only msg, keeping its parent unchanged.
        screen = (self.directory / "screen.yml").read_text()
        shifted = screen.replace("        msg:", "      msg:")
        self.assertNotEqual(screen, shifted)
        (self.directory / "shifted.yml").write_text(shifted)
        failure = subprocess.run(["ansible-playbook", "shifted.yml"], cwd=self.directory,
                                 env=self.env, text=True, capture_output=True, timeout=30)
        self.assertNotEqual(failure.returncode, 0)
        self.assertIn("conflicting action statements: ansible.builtin.debug, msg",
                      failure.stdout + failure.stderr)
        self.play("notice.yml")
        notice = self.directory / "notice.txt"
        before = notice.read_text()
        notice.chmod(0o600)
        self.assertIn("changed=1", self.play("notice.yml"))
        self.assertEqual(notice.stat().st_mode & 0o777, 0o644)
        self.assertEqual(notice.read_text(), before)

    def test_inventory(self):
        green = json.loads(self.cmd("ansible-inventory", "--host", "green"))
        self.assertEqual(green["weight"], 30)
        self.assertEqual(green["ansible_connection"], "local")
        self.assertIn("pong", self.cmd("ansible", "web", "--limit", "blue", "-m", "ping"))
        self.assertIn("Узел green", self.play("hello.yml"))
        self.assertIn("blue → 10", self.play("weights.yml"))
        self.assertIn("green → 40", self.play("override.yml"))
        self.assertIn("green → 50", self.play("override.yml", "-e", "weight=50"))

    def test_plan_and_role(self):
        self.play("label.yml")
        self.assertIn("+v2", self.play("label.yml", "--check", "--diff", "-e", "release=v2"))
        self.assertEqual((self.directory/"label.txt").read_text(), "v1\n")
        self.play("site.yml", success=False)
        self.play("-i", "inventories/dev", "site.yml")
        demo = ("-i", "inventories/demo", "site.yml", "-e", "release=v2")
        self.play(*demo)
        self.assertIn("changed=0", self.play(*demo))
        for stage, version in (("dev","v1"), ("demo","v2")):
            out = self.directory / "out" / f"{stage}-node.txt"
            self.assertEqual(out.read_text().strip(), f"{stage} / {stage}-node / {version}")

    def test_vault(self):
        password = self.directory/"password"
        password.write_text(secrets.token_hex(18))
        password.chmod(0o600)
        token = secrets.token_hex(12)
        data = self.directory/"secrets.yml"
        data.write_text("demo_token: " + token)
        self.cmd("ansible-vault","encrypt","secrets.yml","--vault-password-file",str(password))
        self.assertNotIn(token, data.read_text())
        result = self.play("vault.yml","--vault-password-file",str(password))
        self.assertIn("Переменная доступна", result)
        self.assertNotIn(token, result)
        password.write_text(secrets.token_hex(18))
        self.play("vault.yml","--vault-password-file",str(password),success=False)

    @unittest.skipUnless((INTRO/"collections/ansible_collections/community/general").is_dir(),
                         "Install the optional lecture collection to test ini.yml")
    def test_collection(self):
        (self.directory/"collections").symlink_to(INTRO/"collections", target_is_directory=True)
        self.play("ini.yml")
        self.assertIn("changed=0", self.play("ini.yml"))
        self.assertIn("port = 8080", (self.directory/"out/app.ini").read_text())


if __name__ == "__main__":
    unittest.main()
