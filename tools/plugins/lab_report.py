"""Small machine-readable report for the exercises, independent of terminal colors."""
import json
import os
import re
from pathlib import Path
from ansible.plugins.callback import CallbackBase
from ansible.playbook.handler import Handler


def observe(values, lesson, task, data, ok=True):
    """Keep only the small, public results used in the course's variable cards."""
    module = task.action.split(".")[-1]
    name = task.register
    if isinstance(name, dict):
        # ansible-core 2.22 represents plain 'register: x' as a projection.
        name = next((k for k, v in name.items() if v == "_task.polymorphic_result"), None)
    if not isinstance(name, str) or not re.fullmatch(r"[a-zA-Z_]\w{0,79}", name):
        name = None
    if name:
        # A later skipped, hidden or unsupported task may replace the same register.
        for field in ("rc", "stdout", "status", "content"):
            values.pop(f"{name}.{field}", None)
    if ok and module == "set_fact" and "verdict" in task.args:
        values.pop("verdict", None)
    if not ok or task.loop or task.no_log or data.get("_ansible_no_log") or "censored" in data:
        return
    if task.action not in (module, "ansible.builtin."+module, "ansible.legacy."+module):
        return
    facts = data.get("ansible_facts") or {}
    if lesson == "07" and module == "gather_facts":
        if facts.get("ansible_system") in ("Darwin", "Linux"):
            values["ansible_facts.system"] = facts["ansible_system"]
    elif lesson == "14" and module == "set_fact":
        if facts.get("verdict") in ("accepted", "rejected"):
            values["verdict"] = facts["verdict"]
    elif name and module == "command":
        cmd, stdout, rc = data.get("cmd"), data.get("stdout"), data.get("rc")
        if lesson == "07" and cmd == ["uname", "-s"] and stdout in ("Darwin", "Linux"):
            values[name+".stdout"] = stdout
            if rc == 0:
                values[name+".rc"] = rc
        elif lesson == "10" and cmd == ["hostname"] and stdout in ("blue", "green"):
            values[name+".stdout"] = stdout
        elif lesson in ("13", "15") and cmd == ["pgrep", "-x", "nginx"] and rc in (0, 1):
            values[name+".rc"] = rc
    elif name and module == "uri" and lesson in ("13", "15"):
        url = "http://127.0.0.1:8080/" + ("status" if lesson == "13" else "")
        status = data.get("status")
        if data.get("url") != url or not isinstance(status, int) or not 100 <= status <= 599:
            return
        values[name+".status"] = status
        content = data.get("content")
        shape = r"(?:blue|green) v\d{1,5}" if lesson == "13" else r"<h1>(?:blue|green) / v\d{1,5}</h1>"
        if isinstance(content, str) and re.fullmatch(shape+r"\n?", content):
            values[name+".content"] = content


class CallbackModule(CallbackBase):
    CALLBACK_VERSION = 2.0
    CALLBACK_TYPE = "aggregate"
    CALLBACK_NAME = "lab_report"
    CALLBACK_NEEDS_ENABLED = True

    def __init__(self):
        super().__init__()
        self.events = []
        self.lesson = os.getenv("LAB_OBSERVE")
        self.observations = {}

    def record(self, result, ok):
        if not self.lesson:
            return
        host = result._host.get_name()
        targets = ("localhost",) if self.lesson == "07" else ("blue", "green")
        if host in targets:
            observe(self.observations.setdefault(host, {}), self.lesson, result._task, result._result, ok)

    def v2_runner_on_skipped(self, result, **kwargs):
        self.record(result, False)

    def v2_runner_on_failed(self, result, **kwargs):
        self.record(result, False)

    def v2_runner_on_ok(self, result, **kwargs):
        task = result._task
        data = result._result
        module = task.action.split(".")[-1]
        event = dict(host=result._host.get_name(), module=module,
                     changed=bool(data.get("changed")), loop=bool(task.loop),
                     role=bool(task._role), registered=bool(task.register),
                     condition=bool(task.when), until=bool(task.until),
                     handler=isinstance(task, Handler))
        if module == "debug" and not task.no_log:
            event["msg"] = str(data.get("msg", ""))
        self.events.append(event)
        self.record(result, True)

    def v2_playbook_on_stats(self, stats):
        filename = os.getenv("LAB_REPORT")
        if filename:
            totals = {host: stats.summarize(host) for host in stats.processed}
            report = dict(events=self.events, totals=totals)
            if self.lesson:
                report["observations"] = {host: row for host, row in self.observations.items() if row}
            Path(filename).write_text(json.dumps(report))
