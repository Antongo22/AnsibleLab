// Complete command output from a disposable course copy (ansible-core 2.22.1).
// 01 runs in examples/intro. 04 uses the original starter, including the failed check.
// Other practice runs use public solutions copied into disposable work directories.
// 08, 11, 13 and 15 start after the initial deployment described on each slide.
// Lab paths and Docker ports are normalized. The SSH session is split by command.
import {introOutputs} from './intro-outputs.js'
const step=(command,output)=>({command,output})
const sshStep=command=>introOutputs['ssh/3'].find(s=>s.command===command)

export const lessonOutputs={
  '01': [
    step("ansible-playbook screen.yml", `PLAY [localhost] ***************************************************************

TASK [Показать версию] *********************************************************
ok: [localhost] => {
    "msg": "Версия v1"
}

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("ansible-playbook screen.yml -e release=v2", `PLAY [localhost] ***************************************************************

TASK [Показать версию] *********************************************************
ok: [localhost] => {
    "msg": "Версия v2"
}

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`)
  ],
  '02': [
    step("./lab plan 2", `work/02/main.yml   →   sandbox/work/02

PLAY [Практика 02] *************************************************************

TASK [Сохранить строку на диске] ***********************************************
--- before
+++ after: /home/student/AnsibleLab/sandbox/work/02/hello.txt
@@ -0,0 +1 @@
+hello ansible

changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("./lab run 2", `work/02/main.yml   →   sandbox/work/02

PLAY [Практика 02] *************************************************************

TASK [Сохранить строку на диске] ***********************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/02/hello.txt", "hello ansible"),
    step("./lab run 2", `work/02/main.yml   →   sandbox/work/02

PLAY [Практика 02] *************************************************************

TASK [Сохранить строку на диске] ***********************************************
ok: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`)
  ],
  '03': [
    step("./lab run 3 -e release=v2 -e app_port=9000", `work/03/main.yml   →   sandbox/work/03

PLAY [Практика 03] *************************************************************

TASK [Подготовить каталог] *****************************************************
changed: [localhost]

TASK [Описать запуск] **********************************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=2    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/03/app/config.env", `VERSION=v2
PORT=9000`),
    step("./lab run 3", `work/03/main.yml   →   sandbox/work/03

PLAY [Практика 03] *************************************************************

TASK [Подготовить каталог] *****************************************************
ok: [localhost]

TASK [Описать запуск] **********************************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=2    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/03/app/config.env", `VERSION=v1
PORT=8080`)
  ],
  '04': [
    step("./lab run 4", `work/04/main.yml   →   sandbox/work/04
work/04/ansible.cfg
forks = 5    always = False

PLAY [Практика 04] *************************************************************

TASK [Настроить порт] **********************************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/04/service.env", `NAME=tasks
PORT=3000
LOG=info
PORT=8080`),
    step("./lab check 4", `work/04/ansible.cfg
forks = 5    always = False

✗ ansible.cfg: в [defaults] задай лимит в два процесса.`)
  ],
  '05': [
    step("./lab run 5", `work/05/main.yml   →   sandbox/work/05

PLAY [Практика 05] *************************************************************

TASK [Записать порты включённых сервисов] **************************************
changed: [localhost] => (item={'name': 'api', 'port': 8000, 'enabled': True})
skipping: [localhost] => (item={'name': 'mail', 'port': 8025, 'enabled': False})
changed: [localhost] => (item={'name': 'web', 'port': 8080, 'enabled': True})

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("ls -1 sandbox/work/05", `api.port
web.port`),
    step("cat sandbox/work/05/api.port", "8000"),
    step("cat sandbox/work/05/web.port", "8080")
  ],
  '06': [
    step("./lab run 6", `work/06/main.yml   →   sandbox/work/06

PLAY [Практика 06] *************************************************************

TASK [Сформировать конфигурацию] ***********************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/06/service.conf", `version=v1
server=blue:8080
server=green:8080`),
    step(`./lab run 6 -e upstreams='[canary]' \\
  -e release=v7 -e debug_mode=true`, `work/06/main.yml   →   sandbox/work/06

PLAY [Практика 06] *************************************************************

TASK [Сформировать конфигурацию] ***********************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/06/service.conf", `version=v7
server=canary:8080
debug=on`)
  ],
  '07': [
    step("uname -s", "Darwin"),
    step("./lab run 7", `work/07/main.yml   →   sandbox/work/07

PLAY [Практика 07] *************************************************************

TASK [Gathering Facts] *********************************************************
ok: [localhost]

TASK [Спросить имя ядра у системы] *********************************************
ok: [localhost]

TASK [Сравнить независимые источники] ******************************************
ok: [localhost] => {
    "changed": false,
    "msg": "Ядро Darwin"
}

TASK [Записать результат команды] **********************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=4    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/07/kernel.txt", "Darwin")
  ],
  '08': [
    step("./lab run 8 -e release=v2", `work/08/main.yml   →   sandbox/work/08

PLAY [Практика 08] *************************************************************

TASK [Подготовить версию] ******************************************************
changed: [localhost]

RUNNING HANDLER [Активировать версию] ******************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=2    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/08/desired.txt", "v2"),
    step("cat sandbox/work/08/active.txt", "v2"),
    step("./lab run 8 -e release=v2", `work/08/main.yml   →   sandbox/work/08

PLAY [Практика 08] *************************************************************

TASK [Подготовить версию] ******************************************************
ok: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/08/active.txt", "v2")
  ],
  '09': [
    step("./lab run 9", `work/09/main.yml   →   sandbox/work/09

PLAY [Практика 09] *************************************************************

TASK [banner : Сгенерировать приветствие роли] *********************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/09/banner.txt", "DevOps @ localhost"),
    step("./lab run 9 -e title=Platform", `work/09/main.yml   →   sandbox/work/09

PLAY [Практика 09] *************************************************************

TASK [banner : Сгенерировать приветствие роли] *********************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("cat sandbox/work/09/banner.txt", "Platform @ localhost")
  ],
  '10': [
    sshStep("./lab up"),
    step("./lab ansible blue -m ping", `blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`),
    step("./lab ansible web -m ping", `blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
green | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`)
  ],
  '11': [
    step("./lab run 11 -e region=test", `work/11/main.yml   →   blue + green

PLAY [Практика 11] *************************************************************

TASK [Настроить узел] **********************************************************
changed: [green]
changed: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("./lab ansible web -m command -a 'cat /home/student/region.env'", `blue | CHANGED | rc=0 >>
REGION=test
WEIGHT=10
green | CHANGED | rc=0 >>
REGION=test
WEIGHT=30`)
  ],
  '12': [
    step("./lab run 12", `work/12/main.yml   →   blue + green

PLAY [Практика 12] *************************************************************

TASK [Каталог для серверной настройки] *****************************************
changed: [blue]
changed: [green]

TASK [Разрешить группе только чтение] ******************************************
changed: [green]
changed: [blue]

TASK [Проверить чтение от student] *********************************************
ok: [green]
ok: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=3    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=3    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    sshStep("./lab ssh blue"),
    step("id -un", "student"),
    step("ls -ld /opt/ith-lab /opt/ith-lab/policy.txt", `drwxr-x---    2 root     student       4096 Dec 31 12:57 /opt/ith-lab
-rw-r-----    1 root     student         10 Dec 31 12:57 /opt/ith-lab/policy.txt`),
    step("cat /opt/ith-lab/policy.txt", "read only"),
    sshStep("exit")
  ],
  '13': [
    step("./lab run 13 -e release=v2", `work/13/main.yml   →   blue + green

PLAY [Практика 13] *************************************************************

TASK [Опубликовать проверенную конфигурацию Nginx] *****************************
changed: [green]
changed: [blue]

TASK [Проверить наличие процесса] **********************************************
ok: [blue]
ok: [green]

TASK [Запустить Nginx при отсутствии процесса] *********************************
skipping: [blue]
skipping: [green]

TASK [Применить настройки до запроса] ******************************************

TASK [Применить настройки до запроса] ******************************************

RUNNING HANDLER [Перечитать конфигурацию] **************************************
changed: [green]
changed: [blue]

TASK [Дождаться новой версии] **************************************************
ok: [green]
ok: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=4    changed=2    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0
green                      : ok=4    changed=2    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0`),
    step("./lab status", `blue    SSH localhost:50001  HTTP http://127.0.0.1:51001/
green   SSH localhost:50002  HTTP http://127.0.0.1:51002/
HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.`),
    step("curl -fsS http://127.0.0.1:51001/status", "blue v2"),
    step("curl -fsS http://127.0.0.1:51002/status", "green v2"),
    step("./lab run 13 -e release=v2", `work/13/main.yml   →   blue + green

PLAY [Практика 13] *************************************************************

TASK [Опубликовать проверенную конфигурацию Nginx] *****************************
ok: [green]
ok: [blue]

TASK [Проверить наличие процесса] **********************************************
ok: [green]
ok: [blue]

TASK [Запустить Nginx при отсутствии процесса] *********************************
skipping: [blue]
skipping: [green]

TASK [Применить настройки до запроса] ******************************************

TASK [Применить настройки до запроса] ******************************************

TASK [Дождаться новой версии] **************************************************
ok: [green]
ok: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=3    changed=0    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0
green                      : ok=3    changed=0    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0`),
    step("curl -fsS http://127.0.0.1:51001/status", "blue v2"),
    step("curl -fsS http://127.0.0.1:51002/status", "green v2")
  ],
  '14': [
    step("./lab run 14", `work/14/main.yml   →   blue + green

PLAY [Практика 14] *************************************************************

TASK [Только stable проходит проверку] *****************************************
[ERROR]: Task failed: Action failed: Учебная ошибка. Кандидат не прошёл тест.
Origin: /home/student/AnsibleLab/work/14/main.yml:10:11

 8     - name: Испытать кандидата
 9       block:
10         - name: Только stable проходит проверку
             ^ column 11

fatal: [blue]: FAILED! => {
    "assertion": "candidate == 'stable'",
    "changed": false,
    "evaluated_to": false,
    "msg": "Учебная ошибка. Кандидат не прошёл тест."
}
fatal: [green]: FAILED! => {
    "assertion": "candidate == 'stable'",
    "changed": false,
    "evaluated_to": false,
    "msg": "Учебная ошибка. Кандидат не прошёл тест."
}

TASK [Отметить отклонённую версию] *********************************************
ok: [blue]
ok: [green]

TASK [Сохранить решение] *******************************************************
changed: [blue]
changed: [green]

PLAY RECAP *********************************************************************
blue                       : ok=2    changed=1    unreachable=0    failed=0    skipped=0    rescued=1    ignored=0
green                      : ok=2    changed=1    unreachable=0    failed=0    skipped=0    rescued=1    ignored=0`),
    step("./lab ansible web -m command -a 'cat /home/student/verdict.txt'", `blue | CHANGED | rc=0 >>
rejected
green | CHANGED | rc=0 >>
rejected`),
    step("./lab run 14 -e candidate=stable", `work/14/main.yml   →   blue + green

PLAY [Практика 14] *************************************************************

TASK [Только stable проходит проверку] *****************************************
ok: [blue] => {
    "changed": false,
    "msg": "All assertions passed"
}
ok: [green] => {
    "changed": false,
    "msg": "All assertions passed"
}

TASK [ansible.builtin.set_fact] ************************************************
ok: [blue]
ok: [green]

TASK [Сохранить решение] *******************************************************
changed: [green]
changed: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=3    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=3    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),
    step("./lab ansible web -m command -a 'cat /home/student/verdict.txt'", `green | CHANGED | rc=0 >>
accepted
blue | CHANGED | rc=0 >>
accepted`)
  ],
  '15': [
    step("./lab status", `blue    SSH localhost:50001  HTTP http://127.0.0.1:51001/
green   SSH localhost:50002  HTTP http://127.0.0.1:51002/
HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.`),
    step("./lab run 15 -e release=v2", `work/15/main.yml   →   blue + green

PLAY [Практика 15] *************************************************************

TASK [site : Подготовить корень сайта] *****************************************
ok: [blue]

TASK [site : Установить конфигурацию] ******************************************
changed: [blue]

TASK [site : Проверить наличие процесса] ***************************************
ok: [blue]

TASK [site : Запустить Nginx при отсутствии процесса] **************************
skipping: [blue]

TASK [site : ansible.builtin.meta] *********************************************

RUNNING HANDLER [site : Перечитать Nginx] **************************************
changed: [blue]

TASK [site : Опубликовать страницу] ********************************************
changed: [blue]

TASK [site : Дождаться ожидаемой страницы до перехода на второй узел] **********
ok: [blue]

PLAY [Практика 15] *************************************************************

TASK [site : Подготовить корень сайта] *****************************************
ok: [green]

TASK [site : Установить конфигурацию] ******************************************
changed: [green]

TASK [site : Проверить наличие процесса] ***************************************
ok: [green]

TASK [site : Запустить Nginx при отсутствии процесса] **************************
skipping: [green]

TASK [site : ansible.builtin.meta] *********************************************

RUNNING HANDLER [site : Перечитать Nginx] **************************************
changed: [green]

TASK [site : Опубликовать страницу] ********************************************
changed: [green]

TASK [site : Дождаться ожидаемой страницы до перехода на второй узел] **********
ok: [green]

PLAY RECAP *********************************************************************
blue                       : ok=6    changed=3    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0
green                      : ok=6    changed=3    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0`),
    step("curl -fsS http://127.0.0.1:51001/", "<h1>blue / v2</h1>"),
    step("curl -fsS http://127.0.0.1:51002/", "<h1>green / v2</h1>"),
    step("./lab run 15 -e release=v2", `work/15/main.yml   →   blue + green

PLAY [Практика 15] *************************************************************

TASK [site : Подготовить корень сайта] *****************************************
ok: [blue]

TASK [site : Установить конфигурацию] ******************************************
ok: [blue]

TASK [site : Проверить наличие процесса] ***************************************
ok: [blue]

TASK [site : Запустить Nginx при отсутствии процесса] **************************
skipping: [blue]

TASK [site : ansible.builtin.meta] *********************************************

TASK [site : Опубликовать страницу] ********************************************
ok: [blue]

TASK [site : Дождаться ожидаемой страницы до перехода на второй узел] **********
ok: [blue]

PLAY [Практика 15] *************************************************************

TASK [site : Подготовить корень сайта] *****************************************
ok: [green]

TASK [site : Установить конфигурацию] ******************************************
ok: [green]

TASK [site : Проверить наличие процесса] ***************************************
ok: [green]

TASK [site : Запустить Nginx при отсутствии процесса] **************************
skipping: [green]

TASK [site : ansible.builtin.meta] *********************************************

TASK [site : Опубликовать страницу] ********************************************
ok: [green]

TASK [site : Дождаться ожидаемой страницы до перехода на второй узел] **********
ok: [green]

PLAY RECAP *********************************************************************
blue                       : ok=5    changed=0    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0
green                      : ok=5    changed=0    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0`),
    step("curl -fsS http://127.0.0.1:51001/", "<h1>blue / v2</h1>"),
    step("curl -fsS http://127.0.0.1:51002/", "<h1>green / v2</h1>"),
    step("./lab run 15 -e release=v1", `work/15/main.yml   →   blue + green

PLAY [Практика 15] *************************************************************

TASK [site : Подготовить корень сайта] *****************************************
ok: [blue]

TASK [site : Установить конфигурацию] ******************************************
changed: [blue]

TASK [site : Проверить наличие процесса] ***************************************
ok: [blue]

TASK [site : Запустить Nginx при отсутствии процесса] **************************
skipping: [blue]

TASK [site : ansible.builtin.meta] *********************************************

RUNNING HANDLER [site : Перечитать Nginx] **************************************
changed: [blue]

TASK [site : Опубликовать страницу] ********************************************
changed: [blue]

TASK [site : Дождаться ожидаемой страницы до перехода на второй узел] **********
ok: [blue]

PLAY [Практика 15] *************************************************************

TASK [site : Подготовить корень сайта] *****************************************
ok: [green]

TASK [site : Установить конфигурацию] ******************************************
changed: [green]

TASK [site : Проверить наличие процесса] ***************************************
ok: [green]

TASK [site : Запустить Nginx при отсутствии процесса] **************************
skipping: [green]

TASK [site : ansible.builtin.meta] *********************************************

RUNNING HANDLER [site : Перечитать Nginx] **************************************
changed: [green]

TASK [site : Опубликовать страницу] ********************************************
changed: [green]

TASK [site : Дождаться ожидаемой страницы до перехода на второй узел] **********
ok: [green]

PLAY RECAP *********************************************************************
blue                       : ok=6    changed=3    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0
green                      : ok=6    changed=3    unreachable=0    failed=0    skipped=1    rescued=0    ignored=0`),
    step("curl -fsS http://127.0.0.1:51001/", "<h1>blue / v1</h1>"),
    step("curl -fsS http://127.0.0.1:51002/", "<h1>green / v1</h1>")
  ]
}
