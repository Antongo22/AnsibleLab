// Журналы учебных запусков на macOS с ansible-core 2.22.1.
// Путь к проекту и порт сайта приведены к учебным значениям.
// Vault использует одноразовый пароль и демонстрационные данные.
const step=(command,output='')=>({command,output})
const version=`ansible [core 2.22.1]
  config file = /Users/student/AnsibleLab/examples/intro/ansible.cfg
  configured module search path = ['/Users/student/.ansible/plugins/modules', '/usr/share/ansible/plugins/modules']
  ansible python module location = /Users/student/AnsibleLab/.venv/lib/python3.14/site-packages/ansible
  ansible collection location = /Users/student/AnsibleLab/examples/intro/collections
  executable location = /Users/student/AnsibleLab/.venv/bin/ansible
  python version = 3.14.6 (main, Jun 10 2026, 10:03:53) [Clang 21.0.0 (clang-2100.0.123.102)] (/Users/student/AnsibleLab/.venv/bin/python)
  jinja version = 3.1.6
  pyyaml version = 6.0.5 (with libyaml v0.2.6)`

export const introOutputs={
 'install/3':[
  step("git clone https://github.com/Antongo22/AnsibleLab.git","Cloning into 'AnsibleLab'..."),
  step("cd AnsibleLab"),
  step("./lab doctor",`Collecting ansible-core==2.22.1 (from -r requirements.txt (line 1))
  Using cached ansible_core-2.22.1-py3-none-any.whl.metadata (7.9 kB)
Collecting jinja2>=3.1.0 (from ansible-core==2.22.1->-r requirements.txt (line 1))
  Using cached jinja2-3.1.6-py3-none-any.whl.metadata (2.9 kB)
Collecting PyYAML>=5.1 (from ansible-core==2.22.1->-r requirements.txt (line 1))
  Using cached pyyaml-6.0.5-cp314-cp314-macosx_11_0_arm64.whl.metadata (2.3 kB)
Collecting cryptography (from ansible-core==2.22.1->-r requirements.txt (line 1))
  Using cached cryptography-51.0.1-cp311-abi3-macosx_11_0_arm64.whl.metadata (4.5 kB)
Collecting packaging (from ansible-core==2.22.1->-r requirements.txt (line 1))
  Using cached packaging-26.4-py3-none-any.whl.metadata (3.5 kB)
Collecting resolvelib<2.0.0,>=0.8.0 (from ansible-core==2.22.1->-r requirements.txt (line 1))
  Using cached resolvelib-1.2.1-py3-none-any.whl.metadata (3.7 kB)
Collecting MarkupSafe>=2.0 (from jinja2>=3.1.0->ansible-core==2.22.1->-r requirements.txt (line 1))
  Using cached markupsafe-3.0.4-cp314-cp314-macosx_11_0_arm64.whl.metadata (2.7 kB)
Collecting cffi>=2.0.0 (from cryptography->ansible-core==2.22.1->-r requirements.txt (line 1))
  Using cached cffi-2.1.1-cp314-cp314-macosx_11_0_arm64.whl.metadata (2.5 kB)
Collecting pycparser (from cffi>=2.0.0->cryptography->ansible-core==2.22.1->-r requirements.txt (line 1))
  Using cached pycparser-3.12-py3-none-any.whl.metadata (9.7 kB)
Using cached ansible_core-2.22.1-py3-none-any.whl (2.5 MB)
Using cached resolvelib-1.2.1-py3-none-any.whl (18 kB)
Using cached jinja2-3.1.6-py3-none-any.whl (134 kB)
Using cached markupsafe-3.0.4-cp314-cp314-macosx_11_0_arm64.whl (12 kB)
Using cached pyyaml-6.0.5-cp314-cp314-macosx_11_0_arm64.whl (182 kB)
Using cached cryptography-51.0.1-cp311-abi3-macosx_11_0_arm64.whl (4.0 MB)
Using cached cffi-2.1.1-cp314-cp314-macosx_11_0_arm64.whl (184 kB)
Using cached packaging-26.4-py3-none-any.whl (140 kB)
Using cached pycparser-3.12-py3-none-any.whl (62 kB)
Installing collected packages: resolvelib, PyYAML, pycparser, packaging, MarkupSafe, jinja2, cffi, cryptography, ansible-core

Successfully installed MarkupSafe-3.0.4 PyYAML-6.0.5 ansible-core-2.22.1 cffi-2.1.1 cryptography-51.0.1 jinja2-3.1.6 packaging-26.4 pycparser-3.12 resolvelib-1.2.1
Python 3.14.6
ansible-playbook [core 2.22.1]
Docker /usr/local/bin/docker`),
  step("./lab web","AnsibleLab  http://127.0.0.1:8765/   •   Ctrl+C или ./lab stop для остановки"),
 ],
 'project/2':[
  step("source .venv/bin/activate"),
  step("cd examples/intro"),
  step("pwd","/Users/student/AnsibleLab/examples/intro"),
  step("ansible --version",version),
 ],
 'project/3':[
  step("cat screen.yml",`- hosts: localhost
  gather_facts: false
  vars:
    release: v1
  tasks:
    - name: Показать версию
      ansible.builtin.debug:
        msg: "Версия {{ release }}"`),
  step("ansible-playbook screen.yml",`
PLAY [localhost] ***************************************************************

TASK [Показать версию] *********************************************************
ok: [localhost] => {
    "msg": "Версия v1"
}

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("ansible-playbook screen.yml -e release=v2",`
PLAY [localhost] ***************************************************************

TASK [Показать версию] *********************************************************
ok: [localhost] => {
    "msg": "Версия v2"
}

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
 ],
 'yaml/3':[
  step("ansible-playbook hello.yml --syntax-check",`
playbook: hello.yml`),
  step("ansible-playbook hello.yml --list-tasks",`
playbook: hello.yml

  play #1 (web): web	TAGS: []
    tasks:
      Подписать узел	TAGS: []`),
 ],
 'config/3':[
  step("ansible --version",version),
  step("ansible-config dump --only-changed",`COLLECTIONS_PATHS(/Users/student/AnsibleLab/examples/intro/ansible.cfg) = ['/Users/student/AnsibleLab/examples/intro/collections']
CONFIG_FILE() = /Users/student/AnsibleLab/examples/intro/ansible.cfg
DEFAULT_FORKS(/Users/student/AnsibleLab/examples/intro/ansible.cfg) = 5
DEFAULT_HOST_LIST(/Users/student/AnsibleLab/examples/intro/ansible.cfg) = ['/Users/student/AnsibleLab/examples/intro/inventory.yml']
DEFAULT_TIMEOUT(/Users/student/AnsibleLab/examples/intro/ansible.cfg) = 10
HOST_KEY_CHECKING(/Users/student/AnsibleLab/examples/intro/ansible.cfg) = True

GALAXY_SERVERS:


CONNECTION:
==========

ssh:
___
host_key_checking(/Users/student/AnsibleLab/examples/intro/ansible.cfg) = True
timeout(/Users/student/AnsibleLab/examples/intro/ansible.cfg) = 10`),
  step("ANSIBLE_FORKS=2 ansible-config dump --only-changed | grep DEFAULT_FORKS","DEFAULT_FORKS(env: ANSIBLE_FORKS) = 2"),
 ],
 'inventory/3':[
  step("ansible-inventory --graph",`@all:
  |--@ungrouped:
  |--@web:
  |  |--blue
  |  |--green`),
  step("ansible-inventory --host green",`{
    "ansible_connection": "local",
    "ansible_python_interpreter": "{{ ansible_playbook_python }}",
    "region": "classroom",
    "weight": 30
}`),
  step("ansible-playbook hello.yml --limit blue --list-hosts",`
playbook: hello.yml

  play #1 (web): web	TAGS: []
    pattern: ['web']
    hosts (1):
      blue`),
 ],
 'adhoc/2':[
  step("ansible blue -m ansible.builtin.command -a 'uname -s'",`blue | CHANGED | rc=0 >>
Darwin`),
  step("ansible-doc -s ansible.builtin.command",`- name: Execute commands on targets
  command:
      argv:                  # Passes the command as a list rather than a string.
                             # Use \`argv' to avoid
                             # quoting values that
                             # would otherwise be
                             # interpreted
                             # incorrectly (for
                             # example "user
                             # name"). Only the
                             # string (free form)
                             # or the list (argv)
                             # form can be
                             # provided, not both.
                             # One or the other
                             # must be provided.
      chdir:                 # Change into this directory before running the
                             # command.
      cmd:                   # The command to run.
      creates:               # A filename or (since 2.0) glob pattern. If a
                             # matching file
                             # already exists,
                             # this step *will
                             # not* be run. This
                             # is checked before
                             # \`removes' is
                             # checked.
      expand_argument_vars:   # Expands the arguments that are variables, for
                             # example \`$HOME'
                             # will be expanded
                             # before being passed
                             # to the command to
                             # run. If a variable
                             # is not matched, it
                             # is left unchanged,
                             # unlike shell
                             # substitution which
                             # would remove it.
                             # Set to \`false' to
                             # disable expansion
                             # and treat the value
                             # as a literal
                             # argument.
      free_form:             # The command module takes a free form string as a
                             # command to run.
                             # There is no actual
                             # parameter named
                             # \`free_form'.
      removes:               # A filename or (since 2.0) glob pattern. If a
                             # matching file
                             # exists, this step
                             # *will* be run. This
                             # is checked after
                             # \`creates' is
                             # checked.
      stdin:                 # Set the stdin of the command directly to the
                             # specified value.
      stdin_add_newline:     # If set to \`true', append a newline to stdin data.
      strip_empty_ends:      # Strip empty lines from the end of stdout/stderr in
                             # result.`),
 ],
 'adhoc/3':[
  step("ansible web -m ping",`green | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`),
  step("ansible blue -m setup -a 'filter=ansible_system'",`blue | SUCCESS => {
    "ansible_facts": {
        "ansible_system": "Darwin"
    },
    "changed": false
}`),
  step("ansible green -m debug -a 'var=weight'",`green | SUCCESS => {
    "weight": 30
}`),
 ],
 'check/3':[
  step("ansible-playbook label.yml",`
PLAY [blue] ********************************************************************

TASK [Записать учебную версию] *************************************************
changed: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("ansible-playbook label.yml --check --diff -e release=v2",`
PLAY [blue] ********************************************************************

TASK [Записать учебную версию] *************************************************
--- before: /Users/student/AnsibleLab/examples/intro/label.txt
+++ after: /Users/student/AnsibleLab/examples/intro/label.txt
@@ -1 +1 @@
-v1
+v2

changed: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("cat label.txt","v1"),
 ],
 'galaxy/3':[
  step("ansible-galaxy collection install -r requirements.yml -p ./collections",`Starting galaxy collection install process
Process install dependency map
Starting collection install process
Downloading https://galaxy.ansible.com/api/v3/plugin/ansible/content/published/collections/artifacts/community-general-14.1.0.tar.gz to /Users/student/.ansible/tmp/ansible-local-8741742xb030o/tmpr12muwdd/community-general-14.1.0-sp7zq78t
Installing 'community.general:14.1.0' to '/Users/student/AnsibleLab/examples/intro/collections/ansible_collections/community/general'
community.general:14.1.0 was installed successfully
Downloading https://galaxy.ansible.com/api/v3/plugin/ansible/content/published/collections/artifacts/community-library_inventory_filtering_v1-1.1.5.tar.gz to /Users/student/.ansible/tmp/ansible-local-8741742xb030o/tmpr12muwdd/community-library_inventory_filtering_v1-1.1.5-qbzlff_q
Installing 'community.library_inventory_filtering_v1:1.1.5' to '/Users/student/AnsibleLab/examples/intro/collections/ansible_collections/community/library_inventory_filtering_v1'
community.library_inventory_filtering_v1:1.1.5 was installed successfully`),
  step("ansible-playbook ini.yml",`
PLAY [blue] ********************************************************************

TASK [Подготовить каталог] *****************************************************
changed: [blue]

TASK [Задать порт приложения] **************************************************
changed: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=2    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("ansible-playbook ini.yml",`
PLAY [blue] ********************************************************************

TASK [Подготовить каталог] *****************************************************
ok: [blue]

TASK [Задать порт приложения] **************************************************
ok: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("cat out/app.ini",`
[server]
port = 8080`),
 ],
 'ssh/3':[
  step("./lab up",`blue    SSH localhost:50001  HTTP http://127.0.0.1:51001/
green   SSH localhost:50002  HTTP http://127.0.0.1:51002/
HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.
blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
green | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`),
  step("./lab status",`blue    SSH localhost:50001  HTTP http://127.0.0.1:51001/
green   SSH localhost:50002  HTTP http://127.0.0.1:51002/
HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.`),
  step("./lab ssh blue",`Welcome to Alpine!

The Alpine Wiki contains a large amount of how-to guides and general
information about administrating Alpine systems.
See <https://wiki.alpinelinux.org/>.

You can setup the system with the command: setup-alpine

You may change this message by editing /etc/motd.`),
  step("whoami","student"),
  step("exit","Connection to 127.0.0.1 closed."),
  step("./lab ansible blue -m ping",`blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`),
 ],
 'priority/3':[
  step("ansible-playbook weights.yml",`
PLAY [web] *********************************************************************

TASK [Показать выбранное значение] *********************************************
ok: [blue] => {
    "msg": "blue → 10"
}
ok: [green] => {
    "msg": "green → 30"
}

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("ansible-playbook override.yml",`
PLAY [web] *********************************************************************

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "blue → 40"
}
ok: [green] => {
    "msg": "green → 40"
}

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("ansible-playbook override.yml -e weight=50",`
PLAY [web] *********************************************************************

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "blue → 50"
}
ok: [green] => {
    "msg": "green → 50"
}

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
 ],
 'vault/3':[
  step("head -n 1 secrets.yml","$ANSIBLE_VAULT;1.1;AES256"),
  step("ansible-vault edit secrets.yml","Vault password:"),
  step("ansible-vault rekey secrets.yml",`Vault password:
New Vault password:
Confirm New Vault password:
Rekey successful`),
 ],
 'secrets/2':[
  step("ansible-vault encrypt_string --prompt",`New Vault password:
Confirm New Vault password:
Variable name (enter for no name): demo_token
String to encrypt (hidden):
Encryption successful
demo_token: !vault |
          $ANSIBLE_VAULT;1.1;AES256
          38663065306332623562613639616461616535623862643966346665353534653439343338643635
          6566643266633965373430663634323531326236613536340a313135636335366331366333623331
          39323637616465366464386435383262616462346565623866613531623436303035393261396334
          3961356434653864360a633539333037646164313731616636613038316135653336646561373835
          3666`),
 ],
 'secrets/3':[
  step("ansible-playbook vault.yml --ask-vault-pass",`Vault password:

PLAY [blue] ********************************************************************

TASK [Проверить наличие учебного значения] *************************************
ok: [blue]

TASK [Сообщить результат без значения] *****************************************
ok: [blue] => {
    "msg": "Переменная доступна"
}

PLAY RECAP *********************************************************************
blue                       : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
 ],
 'environments/3':[
  step("ansible-playbook -i inventories/dev site.yml",`
PLAY [all] *********************************************************************

TASK [Проверить выбор учебной среды] *******************************************
ok: [dev-node] => {
    "changed": false,
    "msg": "All assertions passed"
}

TASK [banner : Подготовить каталог] ********************************************
ok: [dev-node]

TASK [banner : Создать баннер для узла] ****************************************
changed: [dev-node]

PLAY RECAP *********************************************************************
dev-node                   : ok=3    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("ansible-playbook -i inventories/demo site.yml -e release=v2",`
PLAY [all] *********************************************************************

TASK [Проверить выбор учебной среды] *******************************************
ok: [demo-node] => {
    "changed": false,
    "msg": "All assertions passed"
}

TASK [banner : Подготовить каталог] ********************************************
ok: [demo-node]

TASK [banner : Создать баннер для узла] ****************************************
changed: [demo-node]

PLAY RECAP *********************************************************************
demo-node                  : ok=3    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
  step("cat out/dev-node.txt out/demo-node.txt",`dev / dev-node / v1
demo / demo-node / v2`),
 ],
}
