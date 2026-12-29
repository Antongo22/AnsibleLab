"""Small machine-readable report for the exercises, independent of terminal colors."""
import json
import os
from pathlib import Path
from ansible.plugins.callback import CallbackBase
from ansible.playbook.handler import Handler


class CallbackModule(CallbackBase):
    CALLBACK_VERSION = 2.0
    CALLBACK_TYPE = "aggregate"
    CALLBACK_NAME = "lab_report"
    CALLBACK_NEEDS_ENABLED = True

    def __init__(self):
        super().__init__()
        self.events = []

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

    def v2_playbook_on_stats(self, stats):
        filename = os.getenv("LAB_REPORT")
        if filename:
            totals = {host: stats.summarize(host) for host in stats.processed}
            Path(filename).write_text(json.dumps(dict(events=self.events, totals=totals)))
