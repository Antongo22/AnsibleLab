// Standalone examples run in a fresh directory with the local inventory.
export const localSyntax={
 '01':{
  title:'Как вывести действие и имя узла',
  files:{'example.yml':`---
- name: Проверка цели
  hosts: localhost
  gather_facts: false
  vars:
    job: backup
  tasks:
    - name: Показать план
      ansible.builtin.debug:
        msg: "Задача {{ job }} на {{ inventory_hostname }}"`},
  run:'ansible-playbook examples/syntax/01/example.yml',
  out:'Задача backup на localhost',
  note:'Задача печатает план. Резервная копия при этом не создаётся. Замени backup на update и повтори запуск. В сообщении изменится действие, а имя узла останется прежним.',
  rows:[
   ['ansible-playbook','Программа, которая читает и выполняет плейбук'],
   ['examples/syntax/01/example.yml','Путь к файлу YAML от корня проекта. / разделяет имена'],
   ['---','Три дефиса отмечают начало документа YAML'],
   ['- name: Проверка цели','Дефис начинает блок. Подпись name видна после PLAY'],
   [': и пробел','Отделяют ключ от значения на той же строке'],
   ['hosts: localhost','Выбрать этот компьютер из списка узлов'],
   ['gather_facts: false','Пропустить сбор сведений об операционной системе'],
   ['vars:','Ниже с отступом идут переменные этого блока'],
   ['job: backup','Задать переменной job текстовое значение backup'],
   ['tasks:','Список действий. Вложенный дефис начинает задачу'],
   ['name: Показать план','Подпись отдельной задачи в строке TASK'],
   ['ansible.builtin.debug','Из встроенного набора ansible.builtin взять модуль вывода'],
   ['msg: "…"','Кавычки ограничивают текст сообщения и в вывод не попадают'],
   ['{{ … }}','Подставить значение. inventory_hostname даёт имя узла']
  ]
 },
 '02':{
  title:'Файл с правами 0640',
  files:{'example.yml':`- hosts: localhost
  gather_facts: false
  tasks:
    - name: Сохранить результат проверки
      ansible.builtin.copy:
        dest: "{{ playbook_dir }}/health.txt"
        content: "api ready\\n"
        mode: "0640"`},
  run:'ansible-playbook examples/syntax/02/example.yml\ncat examples/syntax/02/health.txt',
  out:'api ready',
  note:'Проверь, что файл появился рядом с плейбуком. При повторе ожидай changed=0. Замени ready на busy и запусти снова. Строка сменится на api busy, а права останутся прежними.',
  rows:[
   ['ansible-playbook','Запустить плейбук по пути от корня проекта'],
   ['hosts: localhost','Писать файл на этом компьютере'],
   ['gather_facts: false','Сведения об ОС для записи этого текста не нужны'],
   ['tasks:','Начать список задач'],
   ['- name:','Дать первой задаче имя для журнала'],
   ['ansible.builtin.copy','Задать содержимое и права всего файла'],
   ['dest:','Указать путь назначения на выбранном узле'],
   ['{{ playbook_dir }}','Подставить полный путь к папке плейбука'],
   ['/health.txt','Косая черта отделяет имя файла от пути к папке'],
   ['content: "…"','Передать текст напрямую в двойных кавычках YAML'],
   ['\\n','В двойных кавычках эта пара даёт один перевод строки'],
   ['mode: "0640"','Задать права строкой. Каждая цифра может быть от 0 до 7'],
   ['6 / 4 / 0','Владелец читает и пишет, группа читает, остальным доступа нет'],
   ['cat','Напечатать содержимое health.txt по указанному пути']
  ]
 },
 '03':{
  title:'Файл внутри новой папки',
  files:{'example.yml':`- hosts: localhost
  gather_facts: false
  vars:
    zone: west
  tasks:
    - ansible.builtin.file:
        path: "{{ playbook_dir }}/data"
        state: directory
    - ansible.builtin.copy:
        dest: "{{ playbook_dir }}/data/node.env"
        content: |
          ZONE={{ zone }}`},
  run:'ansible-playbook examples/syntax/03/example.yml -e zone=east\ncat examples/syntax/03/data/node.env',
  out:'ZONE=east',
  note:'Сначала появится папка data, затем файл node.env. Убери из команды только -e zone=east и повтори обе строки. Значение из vars вернётся в файл, и cat покажет ZONE=west.',
  rows:[
   ['hosts: localhost','Обе задачи относятся к одному локальному узлу'],
   ['gather_facts: false','Выполнить задачи без сбора сведений об узле'],
   ['vars:','Раздел исходных значений для задач'],
   ['zone: west','Если нет переопределения, zone содержит текст west'],
   ['tasks:','Два дефиса на одном уровне задают две задачи по порядку'],
   ['ansible.builtin.file','Подготовить объект по указанному пути'],
   ['path: "{{ playbook_dir }}/data"','Полный путь к data в папке плейбука'],
   ['state: directory','Нужна папка. Если её ещё нет, создать её'],
   ['ansible.builtin.copy','Записать файл после подготовки папки'],
   ['dest:','Место записи файла. Здесь это node.env внутри data'],
   ['content: |','Следующие строки с отступом образуют текст с переносами'],
   ['ZONE={{ zone }}','ZONE= попадёт в файл буквально, после него значение zone'],
   ['-e zone=east','Заменить значение zone на east для этого запуска'],
   ['cat','Прочитать node.env по пути относительно корня проекта']
  ]
 },
 '04':{
  title:'Как найти LEVEL и пропустить OLD_LEVEL',
  files:{
   'example.yml':`- hosts: localhost
  gather_facts: false
  vars:
    level: debug
  tasks:
    - ansible.builtin.lineinfile:
        path: "{{ playbook_dir }}/log.env"
        regexp: '^LEVEL='
        line: "LEVEL={{ level }}"`,
   'initial.env':`LEVEL=info
OLD_LEVEL=warn`
  },
  run:'cp examples/syntax/04/initial.env examples/syntax/04/log.env\nansible-playbook examples/syntax/04/example.yml\ncat examples/syntax/04/log.env',
  out:'LEVEL=debug\nOLD_LEVEL=warn',
  note:'Команда cp готовит исходный файл. Для повтора выполни две последние строки без cp. Замени debug на error. Только первая строка станет LEVEL=error, а OLD_LEVEL=warn сохранится.',
  rows:[
   ['cp источник копия','Скопировать initial.env в log.env, заменив прежний файл'],
   ['hosts: localhost','Изменить файл на этом компьютере'],
   ['gather_facts: false','Пропустить сбор сведений об узле'],
   ['level: debug','В vars задать нужный уровень подробности журнала'],
   ['tasks:','Начать список с одной задачи изменения строки'],
   ['ansible.builtin.lineinfile','Заменить последнюю подходящую строку в файле'],
   ['path:','Путь к готовому файлу с настройками'],
   ['{{ playbook_dir }}/log.env','Искать log.env рядом с example.yml'],
   ['regexp:','Правило поиска совпадения в каждой строке'],
   ["'^LEVEL='","Одинарные кавычки ограничивают правило в YAML"],
   ['^','Начать поиск с первой позиции. OLD_LEVEL не подходит'],
   ['LEVEL=','Совпадают эти буквы и знак равенства при любом значении'],
   ['line: "…"','Полный текст новой строки, включая имя настройки'],
   ['{{ level }}','Подставить нужное значение вместо выражения'],
   ['cat','Напечатать обе строки log.env после выполнения задачи']
  ]
 },
 '05':{
  title:'Отбор подключённых дисков',
  files:{'example.yml':`- hosts: localhost
  gather_facts: false
  vars:
    disks:
      - {name: data, size: 40, mounted: true}
      - {name: logs, size: 12, mounted: false}
  tasks:
    - ansible.builtin.debug:
        msg: "{{ item.name }} {{ item.size | string }} GB"
      loop: "{{ disks }}"
      when: item.mounted`},
  run:'ansible-playbook examples/syntax/05/example.yml',
  out:'data 40 GB',
  note:'Выведем объём подключённых дисков в гигабайтах по данным из списка. Для logs сейчас виден пропуск. Замени false у logs на true и запусти снова. Появится ещё одно сообщение logs 12 GB.',
  rows:[
   ['hosts: localhost','Запустить пример на этом компьютере'],
   ['gather_facts: false','Здесь сведения о дисках заданы вручную'],
   ['disks:','В vars объявить список записей о дисках'],
   ['- {…}','Дефис начинает элемент. В скобках словарь свойств диска'],
   ['name: data, size: 40','Запятая отделяет пары. Имя задано текстом, размер числом'],
   ['mounted: true','Логический признак. true означает «да», false — «нет»'],
   ['- ansible.builtin.debug:','В списке tasks одна задача вывода для всех дисков'],
   ['loop: "{{ disks }}"','Взять очередной элемент списка и назвать его item'],
   ['when: item.mounted','Проверить признак до вызова debug для каждого элемента'],
   ['отступ у when и loop','Оба ключа относятся к задаче и выровнены с именем модуля'],
   ['msg: "…"','Сообщение для элемента, который прошёл проверку'],
   ['{{ item.name }}','Точка выбирает поле name из записи текущего диска'],
   ['item.size | string','Знак | передаёт число фильтру string для перевода в текст'],
   ['GB','Обычные буквы за скобками, обозначение гигабайтов']
  ]
 },
 '06':{
  title:'Список пакетов из шаблона',
  files:{
   'example.yml':`- hosts: localhost
  gather_facts: false
  vars:
    packages: [curl, git]
    show_total: true
  tasks:
    - ansible.builtin.template:
        src: list.j2
        dest: "{{ playbook_dir }}/list.txt"`,
   'templates/list.j2':`{% for pkg in packages %}
{{ pkg }}
{% endfor %}
{% if show_total %}
count={{ packages | length }}
{% endif %}`
  },
  run:'ansible-playbook examples/syntax/06/example.yml\ncat examples/syntax/06/list.txt',
  out:'git\ncount=2',
  note:'В файл попадут curl, git и общее число пакетов. Список описан вручную, установка программ не выполняется. Замени true на false. Имена останутся, а последняя строка count=2 исчезнет.',
  rows:[
   ['hosts: localhost','Сформировать файл на этом компьютере'],
   ['gather_facts: false','Значения берутся из плейбука без опроса системы'],
   ['packages:','В разделе vars задать список названий программ'],
   ['[curl, git]','Квадратные скобки задают список, запятая разделяет имена'],
   ['show_total: true','Включить показ количества пакетов'],
   ['- ansible.builtin.template:','Задача заполнения текстового шаблона данными узла'],
   ['src: list.j2','Взять шаблон из папки templates рядом с плейбуком'],
   ['dest:','Записать результат в list.txt в папке playbook_dir'],
   ['{% for pkg in packages %}','Перебрать список. Очередное имя доступно как pkg'],
   ['{{ pkg }}','Напечатать имя пакета на отдельной строке'],
   ['{% endfor %}','Здесь заканчивается повторяющаяся часть шаблона'],
   ['{% if show_total %}','Включить следующую часть, если show_total истинно'],
   ['count={{ packages | length }}','После count= вывести число элементов через фильтр length'],
   ['{% endif %}','Завершить условный блок']
  ]
 },
 '07':{
  title:'Как сверить версию ядра',
  files:{'example.yml':`- hosts: localhost
  gather_facts: true
  tasks:
    - ansible.builtin.command: uname -r
      register: result
      changed_when: false
    - ansible.builtin.assert:
        that:
          - result.rc == 0
          - result.stdout == ansible_facts['kernel']
        success_msg: "Версия ядра совпала"`},
  run:'ansible-playbook examples/syntax/07/example.yml',
  out:'Версия ядра совпала',
  note:'Команда и Ansible независимо получают версию ядра ОС. Замени у uname флаг -r на -s. Команда успешно выведет имя ядра, но оно не совпадёт с версией. Вторая проверка остановит запуск.',
  rows:[
   ['hosts: localhost','Проверить систему на этом компьютере'],
   ['gather_facts: true','Собрать сведения об узле до выполнения задач'],
   ['tasks:','Выполнить команду и затем проверить её результат'],
   ['ansible.builtin.command','Запустить программу на выбранном узле'],
   ['uname -r','Опция -r просит uname вывести версию ядра ОС'],
   ['register: result','Сохранить ответ модуля под именем result'],
   ['changed_when: false','Команда только читает данные. Ошибки по-прежнему видны'],
   ['ansible.builtin.assert','Прервать выполнение, если хотя бы одно условие ложно'],
   ['that:','Ниже каждый дефис начинает отдельное условие'],
   ['result.rc','Точка выбирает код завершения программы'],
   ['== 0','Два знака равенства проверяют совпадение с числом ноль'],
   ['result.stdout','Обычный вывод команды, здесь строка с версией'],
   ["ansible_facts['kernel']","В словаре фактов взять значение по ключу kernel"],
   ['success_msg: "…"','Показать сообщение только после всех успешных проверок']
  ]
 },
 '08':{
  title:'Когда изменится срок хранения',
  files:{'example.yml':`- hosts: localhost
  gather_facts: false
  tasks:
    - ansible.builtin.copy:
        dest: "{{ playbook_dir }}/cache.env"
        content: "TTL=60\\n"
      notify: Сообщить об изменении
  handlers:
    - name: Сообщить об изменении
      ansible.builtin.debug:
        msg: "Срок хранения обновлён"`},
  run:'ansible-playbook examples/syntax/08/example.yml',
  out:'Срок хранения обновлён',
  note:'Первый запуск создаст файл и вызовет обработчик. При повторе сообщение исчезнет. Замени 60 на 90 и запусти ещё раз. После изменения файла в журнале снова появится RUNNING HANDLER.',
  rows:[
   ['hosts: localhost','Задача и обработчик относятся к этому компьютеру'],
   ['gather_facts: false','Пропустить сбор сведений об ОС'],
   ['tasks:','Начать список обычных задач'],
   ['ansible.builtin.copy','Сравнить файл с нужным текстом и при необходимости записать'],
   ['dest:','Путь к cache.env рядом с плейбуком'],
   ['{{ playbook_dir }}','Подставить полный путь к папке плейбука'],
   ['content: "TTL=60\\n"','Задать срок хранения данных в секундах и перевод строки'],
   ['notify:','При изменении поставить указанный обработчик в очередь'],
   ['отступ у notify','Выровнять с именем модуля. Это свойство всей задачи'],
   ['handlers:','На уровне tasks объявить список отложенных задач'],
   ['- name: Сообщить об изменении','Имя обработчика должно точно совпасть с текстом notify'],
   ['ansible.builtin.debug','Вывести сообщение при выполнении обработчика'],
   ['msg: "…"','Текст сообщения внутри кавычек']
  ]
 },
 '09':{
  title:'Срок хранения в настройках роли',
  files:{
   'example.yml':`- hosts: localhost
  gather_facts: false
  roles:
    - retention`,
   'roles/retention/defaults/main.yml':'days: 7',
   'roles/retention/tasks/main.yml':`- name: Настроить хранение копий
  ansible.builtin.template:
    src: policy.j2
    dest: "{{ playbook_dir }}/policy.env"
    mode: "0640"`,
   'roles/retention/templates/policy.j2':'KEEP_DAYS={{ days }}'
  },
  run:'ansible-playbook examples/syntax/09/example.yml\ncat examples/syntax/09/policy.env',
  out:'KEEP_DAYS=7',
  note:'Роль записывает срок хранения копий в файл, сами копии она не меняет. Добавь к команде ansible-playbook параметр -e days=14 и снова прочитай файл. Увидишь KEEP_DAYS=14 вместо KEEP_DAYS=7.',
  rows:[
   ['hosts: localhost','Выбрать узел один раз в основном плейбуке'],
   ['gather_facts: false','Отключить сбор сведений об ОС'],
   ['roles:','Ниже список ролей, подключённых к этому блоку'],
   ['- retention','Дефис начинает элемент. retention — имя папки роли'],
   ['roles/retention/','Папка роли относительно основного плейбука'],
   ['defaults/main.yml','Основной файл исходных значений роли'],
   ['days: 7','Срок хранения по умолчанию равен семи дням'],
   ['tasks/main.yml','Здесь сразу идёт список задач без повторного ключа tasks'],
   ['- name:','Начать задачу с подписи для журнала'],
   ['ansible.builtin.template','Подставить данные в шаблон и сохранить результат'],
   ['src: policy.j2','Искать policy.j2 в папке templates внутри этой роли'],
   ['dest:','Создать policy.env рядом с плейбуком из playbook_dir'],
   ['mode: "0640"','Чтение и запись владельцу, чтение группе, остальным ничего'],
   ['KEEP_DAYS={{ days }}','Сохранить имя настройки и подставить срок после знака =']
  ]
 }
}
