import {baseSyntax} from './base-syntax.js'
import {slide,demo} from './slide.js'
import {introOutputs} from './intro-outputs.js'

// The examples are public teaching material. Never embed a learner's .state.
// https://docs.ansible.com/projects/ansible/latest/inventory_guide/intro_inventory.html
// https://docs.ansible.com/projects/ansible/latest/inventory_guide/implicit_localhost.html
export const introInventory=baseSyntax.inventory.files['inventory.yml']

export const kernel=`- hosts: web
  gather_facts: false
  tasks:
    - ansible.builtin.command: uname -s
      register: kernel
      changed_when: false
    - ansible.builtin.debug:
        msg: >-
          {{ inventory_hostname }}
          {{ kernel.stdout }}`

export const hostsSlide=slide('Кого выбирает hosts?',
 'В списке машин (inventory) под hosts перечисляем узлы. В плейбуке через hosts выбираем узел или группу.',
 {type:'targets',mode:'names'},
 'Имена web, blue и green придумал автор списка. Группы all и ungrouped Ansible создаёт сам. Выбери цель после hosts. Вместо {{ inventory_hostname }} Ansible подставит имя каждого выбранного узла.',
 'Группу web в inventory переименовали в site. Кого теперь выберет hosts: web?',
 'Никого. Чтобы снова выбрать оба узла, укажи hosts: site в плейбуке или верни группе имя web.')

export const localSlide=slide('Как запустить на своём компьютере',
 'Запусти первый урок командой ./lab run 1. В уроках 01–09 AnsibleLab берёт inventory.yml из корня проекта. Плейбук выбирает узел через hosts: localhost.',
 {type:'walk',name:'AnsibleLab/inventory.yml',text:`all:
  hosts:
    localhost:
      ansible_connection: local
      ansible_python_interpreter: "{{ ansible_playbook_python }}"`,
 steps:[
  [1,3,'Узел localhost записан прямо в all. Других групп у него нет, поэтому он входит и в ungrouped.'],
  [4,4,'local запускает команду там, где работает Ansible. На Mac это macOS, при запуске из WSL это Linux внутри WSL.'],
  [5,5,'Для модуля берём тот же Python, которым запустили Ansible. Подставится путь к Python из окружения курса.']
 ]},
 'В плейбуке можно задать connection: local на одном уровне с hosts. В курсе способ подключения уже задан в inventory переменной ansible_connection. Она имеет приоритет над полем connection.',
 'Что будет, если в задании 01 написать hosts: web?',
 'В этом файле нет web, а ./lab run 1 ещё и ограничивает выбор через --limit localhost. Задачи не запустятся.')

export const sshInventory=slide('Как Ansible находит blue',
 'Из корня проекта выполни ./lab up. Docker назначит порты, а стенд запишет их в .state/hosts.yml. Здесь показан пример одного запуска.',
 {type:'walk',name:'.state/hosts.yml · пример',text:`web:
  hosts:
    blue:
      ansible_port: 50001
      http_port: 51001
    green:
      ansible_port: 50002
      http_port: 51002
  vars:
    ansible_host: 127.0.0.1
    ansible_user: student
    ansible_python_interpreter: /usr/local/bin/python3
    ansible_ssh_private_key_file: /opt/lab/.state/id_ed25519`,
 steps:[
  [1,3,'Плейбук выбирает web. Для первой цели inventory_hostname равен blue. Можно обратиться к ней отдельно через hosts: blue.'],
  [4,5,'Порт SSH для blue задан в ansible_port. Docker направит соединение с порта 50001 на порт 22 внутри blue. http_port нужен сайту.'],
  [6,8,'Для green Docker выделил порт 50002. Он ведёт на порт 22 другого контейнера. Свои номера покажет ./lab status.'],
  [9,11,'Оба узла наследуют vars. SSH подключится к 127.0.0.1 на компьютере студента и войдёт в выбранный контейнер как student.'],
  [12,13,'Путь к Python относится к контейнеру. Путь к закрытому ключу относится к компьютеру, с которого запускают Ansible.']
 ]},
 'Здесь SSH работает по умолчанию. Его можно указать явно через ansible_connection: ssh. Docker перенаправляет каждый порт на 127.0.0.1 в свой контейнер.',
 'Какой параметр различает два подключения к 127.0.0.1?',
 'ansible_port. У blue и green разные порты на ноутбуке.')

const local='examples/intro/inventory.yml',remote='.state/hosts.yml'
// Recorded with ansible-core 2.22.1 on macOS and the two course containers.
function run(inventory,os){
 return {command:'ansible-playbook -i '+inventory+' examples/kernel.yml',output:`
PLAY [web] *********************************************************************

TASK [ansible.builtin.command] *************************************************
ok: [blue]
ok: [green]

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "blue ${os}"
}
ok: [green] => {
    "msg": "green ${os}"
}

PLAY RECAP *********************************************************************
blue                       : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`}
}
export const connectionSlide=slide('Где выполнится uname -s?',
 'Плейбук выбирает группу web. Поменяй inventory после -i и проследи, где запустится команда.',
 {type:'targets',mode:'connection',runs:[run(local,'Darwin'),run(remote,'Linux')]},
 'Из корня AnsibleLab выполни source .venv/bin/activate. Для SSH сначала запусти ./lab up. Модуль command узнаёт имя ядра, register сохраняет ответ, а debug выводит имя цели и текст ответа.',
 'В WSL оба запуска показывают Linux. Как отличить контейнеры от своей машины?',
 'Сравни hostname в WSL с ./lab ansible web -m command -a hostname. На стенде ответят blue и green.')

export const terminalSlide=slide('Как проверить без плейбука',
 'Сначала проверь localhost, затем группу web с двумя разными inventory. Ключ -m выбирает модуль, а -a передаёт ему команду.',
 demo([
  {command:'source .venv/bin/activate',output:''},
  {command:"ansible -i inventory.yml localhost -m command -a 'uname -s'",output:`localhost | CHANGED | rc=0 >>
Darwin`},
  {command:`ansible -i ${local} web -m command -a 'uname -s'`,output:`green | CHANGED | rc=0 >>
Darwin
blue | CHANGED | rc=0 >>
Darwin`},
  introOutputs['ssh/3'][0],
  {command:`ansible -i ${remote} web -m command -a 'uname -s'`,output:`blue | CHANGED | rc=0 >>
Linux
green | CHANGED | rc=0 >>
Linux`},
  {command:'./lab ansible web -m command -a hostname',output:`blue | CHANGED | rc=0 >>
blue
green | CHANGED | rc=0 >>
green`}
 ],'AnsibleLab'),
 'В Bash аналог локального вызова на Mac — uname -s. На стенде можно войти через ./lab ssh blue, выполнить uname -s и выйти через exit. Команда ./lab ansible сама добавляет -i .state/hosts.yml. Когда стенд больше не нужен, выполни ./lab down.',
 'Почему рядом с uname написано CHANGED, хотя команда только прочитала имя ядра?',
 'Модуль command по умолчанию отмечает запуск как изменение. В примере kernel.yml для этой проверки задано changed_when: false.')
