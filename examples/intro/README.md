# Ansible с нуля · примеры для лекции

[Вернуться к курсу](../../README.md) · [Лекция на пару](http://127.0.0.1:8765/#class/1) · [Все темы](http://127.0.0.1:8765/#docs)

## Подготовка терминала

Сначала в папке AnsibleLab запусти `./lab web`. Сайт останется работать в этом окне. Открой в той же папке второе окно терминала macOS или Linux. На Windows используй Linux внутри WSL 2. Вводи команды по одной, завершая каждую клавишей Enter.

```bash
source .venv/bin/activate
cd examples/intro
ansible --version
```

1. `source` выполняет команды из файла `activate` в текущем терминале. Теперь доступны программы из `.venv` — папки с Python и инструментами проекта.
2. `cd` меняет текущую папку. Все команды до раздела 7 выполняются из `examples/intro`. Эта папка содержит самостоятельные примеры. Упражнения и отметки о прохождении остаются отдельно.
3. `ansible --version` выводит версию программы и её настройки. В строке `config file` ожидается путь к местному [ansible.cfg](ansible.cfg). Это файл, где Ansible ищет начальные настройки, в том числе путь к списку машин.

Если выбран другой файл, команда `pwd` покажет текущую папку. Вызов `echo "$ANSIBLE_CONFIG"` напечатает значение переменной окружения, которая может задавать путь к настройкам. Знак `$` подставляет значение, кавычки сохраняют его целиком. В новом терминале без переопределений Ansible должен найти местный файл.

Здесь `localhost`, `blue` и `green` выполняют действия **на твоём компьютере**. Имена `blue` и `green` нужны, чтобы показать работу с группами. К отдельным серверам перейдём в конце.

## Первый опыт · версия сервиса

Плейбук — текстовый файл со списком задач. Утилита `ansible-playbook` читает такой файл и запускает задачи. Посмотри [screen.yml](screen.yml). Для вывода версии там есть переменная `release` и задача `debug`.

```bash
ansible-playbook screen.yml
ansible-playbook screen.yml -e release=v2
ansible-playbook screen.yml
```

В журнале после `TASK` найди «Показать версию» и прочитай сообщение `msg`. Сначала увидишь «Версия v1», затем «Версия v2», потом снова «Версия v1». Опция `-e` передаёт переменную на один запуск. В паре `release=v2` слева стоит имя, справа — новое значение.

Теперь открой [notice.yml](notice.yml). Задача `copy` записывает текст в файл рядом с плейбуком. Команда `cat` печатает содержимое файла, а `ls -l` показывает его права и владельца.

```bash
ansible-playbook notice.yml
ansible-playbook notice.yml
cat notice.txt
ls -l notice.txt
```

Ожидаем две строки, обе с переводом строки в конце.

```text
service=api
release=v1
```

В `notice.yml` текст указан явно. Предыдущий запуск `screen.yml` не передаёт ему версию. Если файла ещё нет, в итоге будет `changed=1`. При повторе `changed=0` означает, что этот файл уже соответствует описанию. Режим `0644` даёт владельцу чтение и запись, остальным только чтение.

## 1. Как команда выбирает машины

[Настройки](http://127.0.0.1:8765/#show/config/1) · [Inventory](http://127.0.0.1:8765/#show/inventory/1) · [Разовые команды](http://127.0.0.1:8765/#show/adhoc/1)

Сначала определим, какие настройки отличаются от стандартных. `ansible-config` работает с настройками, `dump` выводит их, а `--only-changed` оставляет только изменённые.

```bash
ansible-config dump --only-changed
ANSIBLE_FORKS=2 ansible-config dump --only-changed | grep DEFAULT_FORKS
```

В файле настроек `forks` задаёт максимальное число параллельных исполнителей. Сначала найди `DEFAULT_FORKS` со значением 5. Во второй команде запись `ANSIBLE_FORKS=2` перед программой меняет эту настройку только для одного вызова. Знак `|` передаёт вывод следующей программе. `grep` оставит строки, в которых есть `DEFAULT_FORKS`.

Список узлов с их группами и параметрами называется inventory. В [inventory.yml](inventory.yml) у обеих целей задано локальное подключение. `ansible-inventory` показывает, как Ansible прочитал список. Опция `--graph` строит дерево групп, `--host green` выводит параметры одного узла.

```bash
ansible-inventory --graph
ansible-inventory --host green
```

Найди группу `web` и узлы `blue` и `green`. В параметрах `green` найди `weight`, то есть вес узла. Значение 30 пришло из [host_vars/green.yml](host_vars/green.yml). В реальном проекте параметры могут содержать закрытые данные, поэтому для общего экрана подойдёт учебный список.

Для одной задачи достаточно утилиты `ansible`. Первым идёт имя группы или узла. Опция `-m` выбирает модуль, то есть готовое действие, а `-a` передаёт ему аргументы.

```bash
ansible web -m ping
ansible blue -m command -a 'uname -s'
ansible green -m debug -a 'var=weight'
```

- `ping` проверяет запуск модуля Python. Ожидай по ответу `pong` от двух узлов.
- `command` выполняет программу. Здесь `uname` сообщает сведения о системе, опция `-s` выбирает имя ядра. Одинарные кавычки объединяют команду с опцией в один аргумент для `-a`.
- `debug` печатает данные. Параметр `var` принимает имя переменной. На `green` увидишь 30.

## 2. Как проверить предполагаемые изменения

[План и проверка](http://127.0.0.1:8765/#show/check/1)

Первые три команды позволяют узнать, что собирается выполнить [hello.yml](hello.yml). Запускает задачи только четвёртая.

```bash
ansible-playbook hello.yml --syntax-check
ansible-playbook hello.yml --list-tasks
ansible-playbook hello.yml --limit blue --list-hosts
ansible-playbook hello.yml
```

- `--syntax-check` проверяет запись плейбука. Доступность узлов и права на запись выяснятся при выполнении.
- `--list-tasks` показывает имена задач.
- `--limit blue` ограничивает выбор узлом `blue`. Опция `--list-hosts` выводит итоговый список целей.
- Без ограничений плейбук покажет «Узел blue» и «Узел green».

[Плейбук label.yml](label.yml) создаёт локальный файл с номером версии. `--check` просит предсказать изменения, `--diff` показывает разницу для модулей, которые это поддерживают.

```bash
ansible-playbook label.yml
ansible-playbook label.yml --check --diff -e release=v2
cat label.txt
```

В плане `-v1` показывает старое содержимое, `+v2` — предложенное. В файле пока остаётся `v1`. Примени версию командой `ansible-playbook label.yml -e release=v2` дважды. Во второй раз должно быть `changed=0`.

## 3. Как выбрать источник переменной

[Приоритеты](http://127.0.0.1:8765/#show/priority/1)

Если одно имя определено в нескольких местах, Ansible выбирает значение по приоритету. Сравни вывод трёх запусков для каждого узла.

```bash
ansible-playbook weights.yml
ansible-playbook override.yml
ansible-playbook override.yml -e weight=50
```

| Откуда берётся вес | blue | green |
|---|---:|---:|
| [Группа](group_vars/web.yml) и [отдельный узел](host_vars/green.yml) | 10 | 30 |
| Плюс `vars` в [плейбуке](override.yml) | 40 | 40 |
| Плюс значение после `-e` | 50 | 50 |

В первом запуске отдельная настройка меняет вес только для `green`. Во втором значение из плейбука действует на оба узла. В третьем побеждает параметр запуска. Здесь вес только выводится. Запись `-e weight=50` в самой утилите Ansible передаёт текст. Для числа можно передать словарь в формате JSON через `-e '{"weight":50}'`. Кавычки снаружи сохраняют его одним аргументом, внутри ключ записан в двойных кавычках, число без кавычек.

## 4. Как подключить сторонний модуль

[Galaxy](http://127.0.0.1:8765/#show/galaxy/1)

Коллекция — набор дополнительных модулей и других компонентов Ansible. Утилита `ansible-galaxy` устанавливает их. Для первой установки нужен интернет. `collection install` устанавливает коллекции, `-r` указывает [список зависимостей](requirements.yml), `-p` выбирает папку установки. `./collections` находится внутри текущей папки.

```bash
ansible-galaxy collection install -r requirements.yml -p ./collections
ansible-galaxy collection list community.general
ansible-doc -s community.general.ini_file
```

`collection list` показывает установленную версию коллекции. `ansible-doc` выводит справку по модулю, `-s` оставляет краткий образец параметров. В полном имени `community.general.ini_file` первые две части обозначают коллекцию, последняя — модуль для правки настроек в файле INI. Для выхода из просмотрщика нажми `q`.

```bash
ansible-playbook ini.yml
ansible-playbook ini.yml
cat out/app.ini
```

В [ini.yml](ini.yml) секция `[server]` получает настройку `port = 8080`. Квадратные скобки в INI выделяют заголовок секции. Повторный запуск оставит файл прежним.

## 5. Как проверить секрет, не показывая его

[Создание Vault](http://127.0.0.1:8765/#show/vault/1) · [Подключение к плейбуку](http://127.0.0.1:8765/#show/secrets/1)

Ansible Vault шифрует файл с переменными. В этом опыте используй только учебные данные и отдельный учебный пароль. Если `secrets.yml` уже существует, создай новый пример в отдельной копии проекта. Чужой файл менять не нужно.

`EDITOR=nano` выбирает терминальный редактор для этого запуска. Команда `create` создаёт зашифрованный файл, пароль вводится по запросу. Если редактор nano отсутствует, укажи имя установленного редактора.

```bash
EDITOR=nano ansible-vault create secrets.yml
```

В редакторе введи одну строку.

```yaml
demo_token: "demo-value"
```

В nano сохрани через Ctrl+O, Enter и выйди через Ctrl+X. Дальше выполняй команды по одной.

```bash
head -n 1 secrets.yml
ansible-playbook vault.yml --ask-vault-pass
EDITOR=nano ansible-vault edit secrets.yml
ansible-vault rekey secrets.yml
ansible-playbook vault.yml --ask-vault-pass
```

1. `head` показывает начало файла. Опция `-n 1` ограничивает вывод одной строкой. Ожидай служебный заголовок Vault.
2. `--ask-vault-pass` запрашивает пароль при запуске. [Плейбук](vault.yml) проверяет, что переменная существует и содержит непустую строку. На экране появится «Переменная доступна».
3. `edit` открывает защищённый файл для изменения. Во время редактирования содержимое видно на экране.
4. `rekey` меняет пароль этого файла. Для последнего запуска нужен уже новый пароль.

## 6. Как перенести одну роль между средами

[Структура проекта](http://127.0.0.1:8765/#show/environments/1)

Роль объединяет связанные задачи и файлы для повторного использования. У среды разработки `dev` и демонстрационной среды `demo` разные списки узлов. Опция `-i` выбирает файл или папку inventory для запуска.

```bash
ansible-playbook -i inventories/dev site.yml --list-hosts
ansible-playbook -i inventories/dev site.yml
ansible-playbook -i inventories/demo site.yml -e release=v2
cat out/dev-node.txt out/demo-node.txt
```

Ожидаются строки `dev / dev-node / v1` и `demo / demo-node / v2`. В [site.yml](site.yml) проверяется имя среды, затем [роль banner](roles/banner/tasks/main.yml) подставляет значения в [шаблон](roles/banner/templates/banner.j2). Смена inventory выбирает другой узел. Параметр `release` меняет только версию.

## 7. Переход на SSH

[SSH-ключи](http://127.0.0.1:8765/#show/keys/1) · [Стенд AnsibleLab](http://127.0.0.1:8765/#show/ssh/3)

SSH — способ войти на другую машину и выполнить команды. Встроенный стенд создаёт собственные ключи. Для уроков 10–15 запусти Docker. Команда `cd ../..` вернёт тебя из `examples/intro` в папку AnsibleLab. Каждое `..` означает переход на уровень выше.

```bash
cd ../..
./lab up
./lab status
./lab ssh blue
```

`up` создаёт и запускает два отдельных учебных сервера внутри Docker. `status` показывает адреса серверов из сохранённых настроек. `ssh blue` открывает терминал внутри узла `blue`. Там выполни две команды.

```bash
whoami
exit
```

`whoami` выведет имя пользователя `student`, `exit` вернёт тебя на свой компьютер. Теперь проверь оба сервера через `./lab ansible web -m ping`. Ожидай два ответа `pong`. Для остановки контейнеров с сохранением их файлов используй `docker compose stop` в папке проекта.

## Справочные материалы

- [Установка и требования к узлам](https://docs.ansible.com/projects/ansible/latest/installation_guide/intro_installation.html), [поиск ansible.cfg](https://docs.ansible.com/projects/ansible/latest/reference_appendices/config.html) и [структура проекта](https://docs.ansible.com/projects/ansible/latest/tips_tricks/sample_setup.html).
- [Устройство inventory](https://docs.ansible.com/projects/ansible/latest/inventory_guide/intro_inventory.html), [разовые команды](https://docs.ansible.com/projects/ansible/latest/command_guide/intro_adhoc.html) и [настройка подключения](https://docs.ansible.com/projects/ansible/latest/inventory_guide/connection_details.html).
- [Переменные и их приоритет](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_variables.html), [установка коллекций](https://docs.ansible.com/projects/ansible/latest/collections_guide/intro_collections.html) и [модуль ini_file](https://docs.ansible.com/projects/ansible/latest/collections/community/general/ini_file_module.html).
- [Шифрование данных](https://docs.ansible.com/projects/ansible/latest/vault_guide/vault_encrypting_content.html).
