export const remoteSyntax={
 '10':{
  title:'Ответ двух узлов по SSH',
  files:{
   'example.yml':`- hosts: web
  gather_facts: false
  tasks:
    - ansible.builtin.ping:
        data: online
      register: link
    - ansible.builtin.debug:
        msg: "{{ inventory_hostname }} → {{ link.ping }}"`
  },
  run:'ansible-playbook -i .state/hosts.yml examples/syntax/10/example.yml',
  out:'blue → online',
  note:'После ./lab up проверь связь с обоими узлами. Для каждого появится своё имя и слово online. Замени online на ready и повтори запуск. Имена сохранятся, текст ответа изменится.',
  rows:[
   ['ansible-playbook','Запускает задачи из файла example.yml'],
   ['-i','Следом указываем файл со списком узлов'],
   ['examples/syntax/10/example.yml','Путь к плейбуку из корня проекта. / разделяет имена папок'],
   ['.state/hosts.yml','Список узлов, который создала команда ./lab up'],
   ['- hosts: web','Начало play для группы web, в ней blue и green'],
   ['gather_facts: false','Пропустить сбор сведений о системе'],
   ['tasks:','Ниже идут задачи. Дефис начинает каждую из них'],
   ['ansible.builtin.ping','Проверить подключение и запуск Python на узле'],
   ['data: online','Вернуть online вместо обычного ответа pong'],
   ['register: link','Сохранить ответ отдельно для каждого узла'],
   ['ansible.builtin.debug','Показать сообщение из поля msg'],
   ['"{{ ... }} → {{ ... }}"','Две подстановки в одной строке. Стрелка останется в тексте'],
   ['inventory_hostname','Имя узла из списка машин'],
   ['link.ping','Точка выбирает поле ping в сохранённом ответе']
  ]
 },
 '11':{
  title:'Общая настройка и исключение',
  files:{
   'example.yml':`- hosts: web
  gather_facts: false
  tasks:
    - ansible.builtin.debug:
        msg: >-
          {{ inventory_hostname }}
          {{ service }} × {{ workers }}`,
   'group_vars/web.yml':`service: api
workers: 2`,
   'host_vars/blue.yml':`workers: 4`
  },
  run:'ansible-playbook -i .state/hosts.yml examples/syntax/11/example.yml',
  out:'blue api × 4',
  note:'В журнале blue получит 4 рабочих процесса, green — 2. Пример только показывает настройки. Замени 2 на 3 в group_vars/web.yml. Изменится только число для green.',
  rows:[
   ['-i .state/hosts.yml','Взять список узлов стенда из папки .state'],
   ['hosts: web','Выбрать оба узла группы web'],
   ['group_vars/web.yml','Общие значения для группы web рядом с плейбуком'],
   ['service: api','Ключ service хранит текст api'],
   ['workers: 2','Число рабочих процессов по умолчанию для группы'],
   ['host_vars/blue.yml','Отдельные значения для узла по его имени в inventory'],
   ['workers: 4','У blue это число заменит 2, а service придёт от группы'],
   ['gather_facts: false','Отключает сбор фактов. Файлы переменных читаются'],
   ['tasks:','Список действий на выбранных узлах'],
   ['- ansible.builtin.debug:','Одна задача вывода с сообщением в поле msg'],
   ['msg: >-','Знак > соединит строки пробелом, дефис уберёт перенос в конце'],
   ['{{ inventory_hostname }}','Подставить имя текущей машины из списка узлов'],
   ['{{ service }} × {{ workers }}','Между значениями останется знак ×. Вычислений здесь нет']
  ]
 },
 '12':{
  title:'Кто владеет каталогом',
  files:{
   'example.yml':`- hosts: web
  gather_facts: false
  tasks:
    - ansible.builtin.stat:
        path: /home/student
      become: false
      register: folder
    - ansible.builtin.debug:
        msg: >-
          Владелец {{ folder.stat.pw_name }}
          Права {{ folder.stat.mode }}`
  },
  run:'ansible-playbook -i .state/hosts.yml examples/syntax/12/example.yml',
  out:'Владелец student',
  note:'Узнай владельца домашней папки без повышения прав. Замени путь на /, корневой каталог Linux. Теперь увидишь владельца root, хотя задачу по-прежнему выполняет student.',
  rows:[
   ['-i .state/hosts.yml','Список серверов содержит имя пользователя SSH'],
   ['hosts: web','Проверить один и тот же путь на blue и green'],
   ['gather_facts: false','Сведения о каталоге запросим сами'],
   ['tasks:','Ниже два действия, чтение свойств и вывод'],
   ['- ansible.builtin.stat:','Получить сведения о файле или каталоге без записи'],
   ['path: /home/student','Начальный / задаёт путь от корня системы на узле'],
   ['become: false','У задачи остаются права пользователя SSH'],
   ['register: folder','Запомнить ответ модуля под именем folder'],
   ['- ansible.builtin.debug:','Вывести сообщение в журнал'],
   ['msg: >-','Соединить строки пробелом и убрать последний перенос'],
   ['{{ folder.stat.pw_name }}','Через точки выбрать свойства объекта и имя владельца'],
   ['{{ folder.stat.mode }}','Подставить права доступа в восьмеричной записи'],
   ['0755','Пример режима. После 0 идут владелец, группа и остальные'],
   ['7 и 5','У каталога 7 даёт все права, 5 — чтение и проход']
  ]
 },
 '13':{
  title:'Готовность локальной страницы',
  files:{
   'example.yml':`- hosts: localhost
  gather_facts: false
  tasks:
    - ansible.builtin.uri:
        url: http://127.0.0.1:18763/status.txt
        use_proxy: false
        return_content: true
      register: page
      until: page.status == 200 and
             (page.content | trim) == 'ready'
      retries: 2
      delay: 1
    - debug: {msg: "{{ page.content | trim }}"}`,
   'status.txt':'ready'
  },
  prepare:'python3 -m http.server 18763 --bind 127.0.0.1 --directory examples/syntax/13',
  run:'ansible-playbook examples/syntax/13/example.yml',
  out:'"msg": "ready"',
  note:'На localhost запрос уходит к серверу Python на своём компьютере. Замени ready в status.txt на busy, оставь условие прежним. Код 200 сохранится, но после двух повторов проверка завершится ошибкой.',
  rows:[
   ['python3 -m http.server','Ключ -m запускает встроенный веб-сервер Python'],
   ['18763','Номер порта, на котором сервер принимает запросы'],
   ['--bind 127.0.0.1','Принимать подключения только с этого компьютера'],
   ['--directory examples/syntax/13','Отдавать файлы из папки примера, начиная от корня проекта'],
   ['ansible.builtin.uri','Запросить содержимое по адресу url методом GET'],
   ['http://127.0.0.1:18763/status.txt','Протокол, адрес, порт после двоеточия и путь к файлу'],
   ['use_proxy: false','Подключиться напрямую, даже если на компьютере настроен прокси'],
   ['return_content: true','Добавить тело ответа в поле content'],
   ['register: page','Сохранить ответ текущей попытки в page'],
   ['until:','Повторять запрос, пока условие не станет истинным'],
   ['page.status == 200 and','Нужен код 200 и выполнение второго условия'],
   ["(page.content | trim) == 'ready'",'Убрать пробелы и переносы по краям, сравнить текст с ready'],
   ['retries: 2','Разрешить два повтора после первого запроса'],
   ['delay: 1','Ждать секунду между попытками'],
   ['debug: {msg: ...}','Краткое имя ansible.builtin.debug. В скобках параметр msg']
  ]
 },
 '14':{
  title:'Результат при нехватке копий',
  files:{
   'example.yml':`- hosts: localhost
  gather_facts: false
  vars:
    replicas: 1
  tasks:
    - block:
        - ansible.builtin.assert: {that: replicas >= 2}
        - ansible.builtin.set_fact: {level: normal}
      rescue:
        - ansible.builtin.set_fact: {level: warning}
      always:
        - ansible.builtin.debug: {var: level}`
  },
  run:'ansible-playbook examples/syntax/14/example.yml',
  out:'"level": "warning"',
  note:'Для надёжности нужны две копии сервиса. При одной увидишь warning и rescued=1. Замени число копий на 2. Условие выполнится, в отчёте будут normal и rescued=0.',
  rows:[
   ['hosts: localhost','Проверить условие локально, без подключения к серверам'],
   ['gather_facts: false','Сведения о системе для проверки числа не нужны'],
   ['vars:','Ниже заданы исходные значения этого play'],
   ['replicas: 1','Число работающих копий задаём вручную'],
   ['tasks:','Список задач начинается с одного блока'],
   ['- block:','Группа задач. При ошибке оставшиеся шаги группы пропускаются'],
   ['ansible.builtin.assert','Завершить задачу ошибкой, если условие that ложно'],
   ['{that: replicas >= 2}','В скобках один параметр, >= означает «больше или равно»'],
   ['ansible.builtin.set_fact','Сохранить переменную на текущем узле'],
   ['{level: normal}','При успешной проверке записать normal в level'],
   ['rescue:','Выполнить вложенные задачи при ошибке внутри block'],
   ['{level: warning}','При отказе сохранить предупреждение в той же переменной'],
   ['always:','Завершающая задача общая для обеих веток'],
   ['debug: {var: level}','Напечатать решение из переменной level']
  ]
 },
 '15':{
  title:'Сколько узлов в партии',
  files:{
   'example.yml':`- hosts: web
  gather_facts: false
  order: sorted
  serial: 1
  any_errors_fatal: true
  roles:
    - report`,
   'roles/report/tasks/main.yml':`- ansible.builtin.debug:
    msg: >-
      {{ inventory_hostname }}
      В партии {{ ansible_play_batch | length }}
- ansible.builtin.assert:
    that: ansible_play_batch | length == 1`
  },
  run:'ansible-playbook -i .state/hosts.yml examples/syntax/15/example.yml',
  out:'blue В партии 1',
  note:'Роль показывает размер партии без изменения серверов. Сначала пройдут задачи blue, затем green. Замени serial на 2. Оба узла попадут в одну партию, и проверка размера завершится ошибкой.',
  rows:[
   ['-i .state/hosts.yml','Взять список узлов работающего стенда'],
   ['hosts: web','Для опыта в группе нужны оба узла'],
   ['gather_facts: false','Отключить сбор сведений о системе'],
   ['order: sorted','Выбирать имена по алфавиту, сначала blue'],
   ['serial: 1','Выполнить весь play на одном узле до перехода к следующему'],
   ['any_errors_fatal: true','При необработанной ошибке остановить следующие партии'],
   ['roles:','Ниже список ролей для каждой партии'],
   ['- report','Подключить роль из папки roles/report'],
   ['tasks/main.yml','Внутри роли этот файл сразу начинается со списка задач'],
   ['debug и msg: >-','Показать две строки как одну без переноса в конце'],
   ['{{ inventory_hostname }}','Подставить имя текущего узла'],
   ['ansible_play_batch','Список активных узлов в текущей партии'],
   ['| length','Передать список фильтру length и получить число элементов'],
   ['assert и that','Проверить через ==, что число узлов равно единице']
  ]
 }
}
