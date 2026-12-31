"""Read-only context for the editor. Only course files are selected here."""
from pathlib import Path

import yaml

import servers


def project_text(path):
    """Never follow a reference outside the checkout, including a linked .state."""
    try:
        if path.resolve() == path.absolute() and path.is_file() and path.stat().st_size <= 131072:
            return path.read_text()
    except (OSError, UnicodeError):
        pass
    return None


def ssh_inventory():
    """Project the generated inventory onto the two lab nodes and public settings."""
    text = project_text(servers.INVENTORY)
    if not text:
        return None
    try:
        group = yaml.safe_load(text)["web"]
        nodes = {}
        for node in servers.NODES:
            source = group["hosts"][node]
            ports = {}
            for name in ("ansible_port", "http_port"):
                port = source[name]
                if type(port) is not int or not 1 <= port <= 65535:
                    return None
                ports[name] = port
            nodes[node] = ports
        # Don't serialize arbitrary host variables, passwords or absolute home paths.
        settings = group.get("vars", {})
        if not isinstance(settings, dict):
            return None
        public = {key: value for key, value in servers.SSH_DEFAULTS.items()
                  if settings.get(key) == value}
        if settings.get("ansible_ssh_private_key_file") in (str(servers.KEY), str(servers.KEY.absolute())):
            public["ansible_ssh_private_key_file"] = str(servers.KEY)
        return {"web": {"hosts": nodes, "vars": public}}
    except (KeyError, TypeError, ValueError, RecursionError, yaml.YAMLError):
        return None


def references(n):
    result = {}

    def add(name, description):
        text = project_text(Path(name))
        if text is not None:
            result[name] = dict(text=text, description=description, preview=False)

    if int(n) < 10:
        add("inventory.yml", "Для localhost задано ansible_connection: local. "
            "Команды выполняются на этом компьютере без SSH.")
    else:
        inventory = ssh_inventory()
        preview = inventory is None
        if preview:
            inventory = {"web": {"hosts": {node: {} for node in servers.NODES}}}
            description = ("Строка hosts: web выбирает blue и green. Нажми «Поднять стенд», "
                           "чтобы увидеть назначенные Docker порты SSH.")
        else:
            description = ("Строка hosts: web выбирает blue и green. Docker выделил каждому узлу свой порт SSH. "
                           "После пересоздания контейнеров номера могут измениться.")
        result[str(servers.INVENTORY)] = dict(
            text=yaml.safe_dump(inventory, sort_keys=False), description=description, preview=preview)

    if n == "04":  # Lesson 04 uses its own editable config instead.
        add("tools/config_demo.yml", "Кнопка «Опыт с ansible.cfg» запускает этот плейбук "
            "с флагом --check для прогноза замены LOG=info на LOG=debug.")
    else:
        add("ansible.cfg", "Общие настройки проекта. Параметр -i при запуске "
            "имеет приоритет над inventory из этого файла.")
    if int(n) >= 10:
        add("compose.yaml", "Docker Compose создаёт контейнеры blue и green. "
            "Тренажёр записывает их имена и порты в .state/hosts.yml.")
    return result
