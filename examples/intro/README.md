# Ansible с нуля · примеры для лекции

[Вернуться к курсу](../../README.md) · [Начать показ](http://127.0.0.1:8765/#show/start/1)

Все команды ниже рассчитаны на терминал macOS или Linux. Для Windows подойдёт WSL 2. Сначала запусти `./lab web` в папке AnsibleLab, а затем открой в ней второй терминал.

```bash
source .venv/bin/activate
cd examples/intro
ansible --version
```

В строке `config file` ожидается путь к [ansible.cfg](ansible.cfg) из этой папки. Если выбран другой файл, посмотри `pwd` и `echo "$ANSIBLE_CONFIG"`. В новой оболочке без переопределений Ansible должен найти местный конфиг. В этом проекте blue и green выполняют задачи **на твоём компьютере**. Отдельные SSH-контейнеры относятся к урокам 10–15 основного тренажёра.

## Первый опыт · объявление для класса

```bash
ansible-playbook screen.yml
ansible-playbook screen.yml -e room=305
ansible-playbook notice.yml
ansible-playbook notice.yml
cat notice.txt
```

[screen.yml](screen.yml) выведет сначала «Кабинет 204», затем «Кабинет 305». Ключ `-e` действует один запуск. В [notice.yml](notice.yml) свой текст из двух строк — «Кабинет 204» и «Начало в 10». Если файла ещё нет, первый запуск покажет `changed=1`, повторный — `changed=0`.

## 1. Как команда выбирает машины

[Настройки](http://127.0.0.1:8765/#show/config/1) · [Inventory](http://127.0.0.1:8765/#show/inventory/1) · [Разовые команды](http://127.0.0.1:8765/#show/adhoc/1)

```bash
ansible-config dump --only-changed
ANSIBLE_FORKS=2 ansible-config dump --only-changed | grep DEFAULT_FORKS
ansible-inventory --graph
ansible-inventory --host green
ansible web -m ping
ansible blue -m command -a 'uname -s'
ansible green -m debug -a 'var=weight'
```

В [inventory.yml](inventory.yml) у обеих целей локальное подключение. В дереве одна группа web с двумя именами. Последняя команда возвращает 30 из [host_vars/green.yml](host_vars/green.yml). Значения переменных могут содержать чувствительные данные, поэтому для общего экрана используем только этот пример.

## 2. Как проверить предполагаемые изменения

[План и проверка](http://127.0.0.1:8765/#show/check/1)

```bash
ansible-playbook hello.yml --syntax-check
ansible-playbook hello.yml --list-tasks
ansible-playbook hello.yml --limit blue --list-hosts
ansible-playbook hello.yml
ansible-playbook label.yml
ansible-playbook label.yml --check --diff -e release=v2
cat label.txt
```

В [hello.yml](hello.yml) меняется только вывод. [label.yml](label.yml) создаёт локальный файл. План показывает разницу между v1 и v2. В файле пока остаётся v1. Чтобы применить версию, выполни `ansible-playbook label.yml -e release=v2` дважды. Во второй раз должно быть `changed=0`.

## 3. Как выбрать источник переменной

[Приоритеты](http://127.0.0.1:8765/#show/priority/1)

```bash
ansible-playbook weights.yml
ansible-playbook override.yml
ansible-playbook override.yml -e '{"weight":50}'
```

| Источники | blue | green |
|---|---:|---:|
| [Группа](group_vars/web.yml) и [хост](host_vars/green.yml) | 10 | 30 |
| Плюс [vars в play](override.yml) | 40 | 40 |
| Плюс дополнительная переменная | 50 | 50 |

## 4. Как подключить сторонний модуль

[Galaxy](http://127.0.0.1:8765/#show/galaxy/1)

Для первой установки нужен интернет. Список зависимостей лежит в [requirements.yml](requirements.yml). Для повторного показа на этой же машине достаточно запустить плейбук.

```bash
ansible-galaxy collection install -r requirements.yml -p ./collections
ansible-galaxy collection list community.general
ansible-doc -s community.general.ini_file
ansible-playbook ini.yml
ansible-playbook ini.yml
cat out/app.ini
```

Выход из просмотрщика справки — клавиша Q. В [ini.yml](ini.yml) секция server получает настройку `port = 8080`. Повторный запуск оставит файл прежним.

## 5. Как проверить секрет, не показывая его

[Создание Vault](http://127.0.0.1:8765/#show/vault/1) · [Подключение к плейбуку](http://127.0.0.1:8765/#show/secrets/1)

Используй только вымышленные значения. Пароль для шифрования вводится по запросу. Если `secrets.yml` уже существует, пропусти создание.

```bash
EDITOR=nano ansible-vault create secrets.yml
```

В редакторе введи одну строку.

```yaml
demo_token: "classroom-example"
```

В nano сохрани через Ctrl+O, Enter и выйди через Ctrl+X. При отсутствии nano выбери другой установленный терминальный редактор. Дальше выполняй команды по одной.

```bash
head -n 1 secrets.yml
ansible-playbook vault.yml --ask-vault-pass
EDITOR=nano ansible-vault edit secrets.yml
ansible-vault rekey secrets.yml
ansible-playbook vault.yml --ask-vault-pass
```

[Плейбук](vault.yml) проверяет непустую строку с помощью assert и сообщает «Переменная доступна». После rekey действует новый пароль. Файл игнорируется Git. Настоящие пароли, закрытые ключи и реальные токены в этом проекте не нужны.

## 6. Как перенести одну роль между средами

[Структура проекта](http://127.0.0.1:8765/#show/environments/1)

```bash
ansible-playbook -i inventories/dev site.yml --list-hosts
ansible-playbook -i inventories/dev site.yml
ansible-playbook -i inventories/demo site.yml -e release=v2
cat out/dev-node.txt out/demo-node.txt
```

Ожидаются строки `dev / dev-node / v1` и `demo / demo-node / v2`. В [site.yml](site.yml) проверяется имя среды, затем [роль banner](roles/banner/tasks/main.yml) подставляет переменные в [шаблон](roles/banner/templates/banner.j2). Смена inventory выбирает другой узел. Параметр release меняет только версию.

## 7. Переход на SSH

[SSH-ключи](http://127.0.0.1:8765/#show/keys/1) · [Стенд AnsibleLab](http://127.0.0.1:8765/#show/ssh/3)

Встроенный стенд создаёт собственные ключи. Для него не нужно выполнять команды со слайдов про отдельную ВМ. Запусти Docker, вернись из examples/intro в корень проекта и выполни команды по одной.

```bash
cd ../..
./lab up
./lab status
./lab ssh blue
whoami
exit
./lab ansible web -m ping
```

Команда whoami выполняется внутри контейнера и выводит student. Команда exit возвращает в локальный терминал. Теперь обе машины должны ответить pong. Чтобы приостановить стенд после занятия, используй `docker compose stop`.

## Справочные материалы

- [Установка и требования к узлам](https://docs.ansible.com/projects/ansible/latest/installation_guide/intro_installation.html), [поиск ansible.cfg](https://docs.ansible.com/projects/ansible/latest/reference_appendices/config.html) и [структура проекта](https://docs.ansible.com/projects/ansible/latest/tips_tricks/sample_setup.html).
- [Устройство inventory](https://docs.ansible.com/projects/ansible/latest/inventory_guide/intro_inventory.html), [разовые команды](https://docs.ansible.com/projects/ansible/latest/command_guide/intro_adhoc.html) и [настройка подключения](https://docs.ansible.com/projects/ansible/latest/inventory_guide/connection_details.html).
- [Переменные и их приоритет](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_variables.html), [установка коллекций](https://docs.ansible.com/projects/ansible/latest/collections_guide/collections_installing.html) и [модуль ini_file](https://docs.ansible.com/projects/ansible/latest/collections/community/general/ini_file_module.html).
- [Шифрование данных](https://docs.ansible.com/projects/ansible/latest/vault_guide/vault_encrypting_content.html) и [работа с зашифрованными файлами](https://docs.ansible.com/projects/ansible/latest/vault_guide/vault_using_encrypted_content.html).
