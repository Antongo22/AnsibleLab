export const ansibleHelp = {
  // Устройство плейбука и выбор узлов
  hosts: [
    'В плейбуке выбирает узел или группу из inventory.',
    'В уроках 10–15 открой .state/hosts.yml рядом с main.yml. Под web и hosts перечислены blue и green. Если указать hosts: blue, задачи получит только blue.',
    '- hosts: web\n  tasks:\n    - ansible.builtin.ping:'
  ],
  all: [
    'Встроенная группа всех узлов в inventory.',
    'Если в списке есть три машины, этот сценарий выберет все три. При запуске выбор можно сузить через --limit.',
    '- hosts: all\n  tasks:\n    - ansible.builtin.ping:'
  ],
  children: [
    'Список вложенных групп в YAML-файле inventory.',
    'Узел db01 входит в группу db. Он также входит в родительскую группу all.',
    'all:\n  children:\n    db:\n      hosts: {db01: {}}'
  ],
  name: [
    'Читаемое название сценария или задачи.',
    'В журнале появится TASK [Проверить связь]. Саму проверку выполняет модуль ping.',
    '- name: Проверить связь\n  ansible.builtin.ping:'
  ],
  gather_facts: [
    'Управляет сбором сведений об узлах в начале сценария.',
    'При true Ansible узнает систему, адреса и другие свойства узла. При false этот шаг пропускается.',
    '- hosts: db\n  gather_facts: true'
  ],
  vars: [
    'Раздел, в котором переменным дают имена и значения.',
    'В этой задаче переменная city хранит «Казань». При выводе Ansible подставит это слово вместо выражения в скобках.',
    '- ansible.builtin.debug:\n    msg: "Город {{ city }}"\n  vars:\n    city: Казань'
  ],
  vars_files: [
    'Список файлов с переменными для сценария.',
    'Ansible прочитает settings.yml на контроллере. Имена из этого файла станут доступны задачам сценария.',
    '- hosts: db\n  vars_files:\n    - settings.yml'
  ],
  pre_tasks: [
    'Задачи, которые выполняются перед ролями и основными задачами.',
    'Так можно проверить подключение до начала настройки.',
    '- hosts: db\n  pre_tasks:\n    - ansible.builtin.ping:'
  ],
  tasks: [
    'Основной список действий в сценарии.',
    'Каждый дефис на этом уровне начинает новый шаг. Здесь Ansible сначала проверит связь, затем выведет сообщение.',
    'tasks:\n  - ansible.builtin.ping:\n  - ansible.builtin.debug:\n      msg: "На связи"'
  ],
  post_tasks: [
    'Задачи после ролей, основных задач и их обработчиков.',
    'Финальную проверку связи удобно выполнить, когда все изменения уже применены.',
    'post_tasks:\n  - ansible.builtin.ping:'
  ],
  roles: [
    'Список ролей, которые нужно применить к узлам.',
    'Роль объединяет задачи, шаблоны и переменные. Здесь Ansible выполнит задачи роли reports перед разделом tasks.',
    '- hosts: db\n  roles:\n    - reports'
  ],
  role: [
    'Имя роли в развёрнутой записи списка roles.',
    'Рядом с именем можно передать данные. Задачи роли reports получат значение weekly для переменной period.',
    'roles:\n  - role: reports\n    vars:\n      period: weekly'
  ],
  order: [
    'Определяет порядок выбора узлов для сценария.',
    'Значение sorted сортирует имена по алфавиту. С serial, равным 1, узел db01 пройдёт все шаги раньше db02.',
    '- hosts: db\n  order: sorted\n  serial: 1'
  ],
  serial: [
    'Делит узлы на группы для поэтапного выполнения сценария.',
    'Если узлов пять, сначала все шаги пройдут два узла, затем ещё два, затем последний.',
    '- hosts: db\n  serial: 2'
  ],
  any_errors_fatal: [
    'Останавливает выполнение для всех узлов при необработанной ошибке на одном из них.',
    'Ansible закончит текущую задачу на узлах, которые обрабатывает вместе. К следующему шагу они уже не перейдут.',
    '- hosts: db\n  any_errors_fatal: true'
  ],
  become: [
    'Включает выполнение от имени другого пользователя.',
    'Обычно это root. Если переход разрешён, команда whoami покажет имя пользователя, от которого она запущена.',
    '- ansible.builtin.command: whoami\n  become: true\n  changed_when: false'
  ],
  become_user: [
    'Задаёт пользователя, от имени которого нужно выполнить задачу.',
    'Переход включает become. Для запуска whoami от имени analyst у подключившегося пользователя должны быть соответствующие права.',
    '- ansible.builtin.command: whoami\n  become: true\n  become_user: analyst\n  changed_when: false'
  ],
  // Условия, циклы и обработка результатов
  register: [
    'Сохраняет результат задачи в переменную на текущем узле.',
    'В следующей задаче можно прочитать result.stdout и увидеть имя пользователя. В result.rc будет код завершения команды.',
    '- ansible.builtin.command: whoami\n  register: result\n  changed_when: false'
  ],
  when: [
    'Условие, которое Ansible проверяет перед выполнением задачи.',
    'Если копирование изменило файл, сообщение появится. Иначе Ansible пропустит шаг. В when выражение пишут без двойных фигурных скобок.',
    '- ansible.builtin.debug:\n    msg: "Файл обновлён"\n  when: copied.changed'
  ],
  changed_when: [
    'Правило, по которому Ansible отмечает задачу как изменившую узел.',
    'whoami только читает данные. Значение false убирает отметку changed и уведомление обработчика. Команда всё равно выполняется.',
    '- ansible.builtin.command: whoami\n  changed_when: false'
  ],
  failed_when: [
    'Задаёт своё условие ошибки по результату задачи.',
    'Команда test проверяет наличие файла. Код 1 означает отсутствие файла. Здесь ошибкой считаются только коды выше 1.',
    '- ansible.builtin.command: test -f /tmp/demo.txt\n  register: check\n  changed_when: false\n  failed_when: check.rc > 1'
  ],
  loop: [
    'Повторяет задачу для каждого элемента списка.',
    'Здесь у задачи будет два запуска. Сначала item получит значение «чай», затем «кофе».',
    '- ansible.builtin.debug:\n    msg: "Напиток — {{ item }}"\n  loop: [чай, кофе]'
  ],
  item: [
    'Текущий элемент цикла loop по умолчанию.',
    'На первом шаге item.title даст «Утро», на втором — «Вечер». Точка выбирает поле из текущей записи.',
    '- ansible.builtin.debug:\n    msg: "{{ item.title }}"\n  loop: [{title: Утро}, {title: Вечер}]'
  ],
  loop_control: [
    'Настройки того, как Ansible выполняет цикл.',
    'Здесь loop_var меняет имя текущего элемента. Внутри задачи к нему обращаются через city.',
    '- ansible.builtin.debug: {var: city}\n  loop: [Омск, Пермь]\n  loop_control:\n    loop_var: city'
  ],
  loop_var: [
    'Своё имя для текущего элемента цикла.',
    'Вместо общего item можно выбрать понятное имя city. Это удобно, если один цикл вложен в другой.',
    'loop: [Омск, Пермь]\nloop_control:\n  loop_var: city'
  ],
  until: [
    'Условие, которое проверяется после каждой попытки выполнить задачу.',
    'Ansible повторяет проверку, пока не найдёт файл или не исчерпает число попыток.',
    '- ansible.builtin.stat: {path: /tmp/ready}\n  register: probe\n  until: probe.stat.exists\n  retries: 4'
  ],
  retries: [
    'Сколько раз разрешено повторить неудачную попытку.',
    'После первого запуска остаются ещё две попытки. Как только условие until выполнится, повторы прекратятся.',
    'until: probe.stat.exists\nretries: 2'
  ],
  delay: [
    'Пауза в секундах между попытками задачи.',
    'Первый запуск начинается сразу. Если условие ложно, перед следующей попыткой Ansible подождёт три секунды.',
    'until: probe.stat.exists\nretries: 4\ndelay: 3'
  ],
  notify: [
    'Ставит обработчик в очередь, если задача сообщила об изменении.',
    'При первом создании папки Ansible запомнит имя «Сообщить о создании». Если папка уже в нужном состоянии, уведомления не будет.',
    '- ansible.builtin.file:\n    path: /tmp/demo-notes\n    state: directory\n  notify: Сообщить о создании'
  ],
  handlers: [
    'Раздел с задачами, которые ждут уведомления через notify.',
    'Имя обработчика должно совпадать с именем в notify. Несколько уведомлений до обработки очереди вызовут его один раз на узле.',
    'handlers:\n  - name: Сообщить о создании\n    ansible.builtin.debug:\n      msg: "Папка создана"'
  ],
  flush_handlers: [
    'Указание выполнить уже вызванные обработчики прямо сейчас.',
    'Следующая задача увидит результат их работы. Обработчики без уведомлений останутся без запуска.',
    '- ansible.builtin.meta: flush_handlers'
  ],
  no_log: [
    'Скрывает подробности задачи в журнале Ansible.',
    'Значение сохраняется для следующих шагов. Отдельная задача debug всё ещё может раскрыть его, поэтому не выводи секреты.',
    '- ansible.builtin.set_fact:\n    private_note: "{{ note }}"\n  no_log: true'
  ],
  block: [
    'Объединяет несколько задач в один блок.',
    'Условие when на уровне блока применяется к каждой задаче внутри него. При enabled со значением false оба шага будут пропущены.',
    '- block:\n    - ansible.builtin.ping:\n    - ansible.builtin.debug: {msg: "Связь есть"}\n  when: enabled'
  ],
  rescue: [
    'Задачи на случай ошибки внутри block.',
    'Если проверка не пройдёт, Ansible выведет сообщение. При недоступности самого узла rescue не запускается.',
    '- block:\n    - ansible.builtin.assert: {that: "count > 0"}\n  rescue:\n    - ansible.builtin.debug: {msg: "Проверь число"}'
  ],
  always: [
    'Завершающие задачи блока.',
    'Если проверка прошла или вернула ошибку, на доступном узле всё равно появится итоговое сообщение.',
    '- block:\n    - ansible.builtin.assert: {that: "count > 0"}\n  always:\n    - ansible.builtin.debug: {msg: "Проверка завершена"}'
  ],
  // Модули и их параметры
  'ansible.builtin': [
    'Коллекция модулей, встроенных в Ansible.',
    'Последняя часть полного имени выбирает действие. Здесь debug выводит сообщение в журнал запуска.',
    '- ansible.builtin.debug:\n    msg: "Начинаем проверку"'
  ],
  'ansible.builtin.debug': [
    'Модуль, который выводит сообщение или значение переменной в журнал Ansible.',
    'В выводе появится «Сервис готов». Сам вывод ничего не меняет на узле. Для своего текста используй msg, для просмотра переменной — var.',
    '- ansible.builtin.debug:\n    msg: "Сервис готов"'
  ],
  msg: [
    'Текст сообщения, которое покажет debug.',
    'Если city равна «Пермь», в журнале появится «Город — Пермь». Отступ под debug связывает msg с этим модулем.',
    '- ansible.builtin.debug:\n    msg: "Город — {{ city }}"'
  ],
  var: [
    'Имя переменной или её поля для вывода через debug.',
    'Если команда сохранена через register в result, Ansible покажет имя result.stdout и его значение. Фигурные скобки не нужны.',
    '- ansible.builtin.debug:\n    var: result.stdout'
  ],
  'ansible.builtin.ping': [
    'Модуль проверки подключения и запуска Ansible на узле.',
    'Если Ansible смог подключиться к узлу и выполнить модуль через Python, в поле check.ping появится ответ pong.',
    '- ansible.builtin.ping:\n  register: check'
  ],
  data: [
    'Текст, который модуль ping вернёт при успешной проверке.',
    'По умолчанию ответ равен pong. С этим параметром в поле ping вернётся «Готов».',
    '- ansible.builtin.ping:\n    data: "Готов"'
  ],
  'ansible.builtin.setup': [
    'Модуль сбора сведений об узле.',
    'Обычно его запускает gather_facts в начале сценария. Такой отдельный шаг позволяет собрать сведения позже.',
    '- ansible.builtin.setup:'
  ],
  'ansible.builtin.command': [
    'Запускает программу на узле и возвращает результат.',
    'whoami выводит имя пользователя. Модуль запускает программу напрямую, поэтому оболочка не обрабатывает символы | и >.',
    '- ansible.builtin.command: whoami\n  register: result\n  changed_when: false'
  ],
  'ansible.builtin.set_fact': [
    'Создаёт или обновляет переменную для текущего узла во время выполнения.',
    'Следующая задача этого запуска сможет прочитать total и получит 12. Файл с переменными останется прежним.',
    '- ansible.builtin.set_fact:\n    total: 12'
  ],
  'ansible.builtin.assert': [
    'Проверяет, что все условия в списке that истинны.',
    'При числе мест от 1 до 8 проверка пройдёт. Если хотя бы одно условие ложно, задача завершится ошибкой.',
    '- ansible.builtin.assert:\n    that:\n      - seats >= 1\n      - seats <= 8'
  ],
  that: [
    'Условия, которые должен проверить модуль assert.',
    'Здесь проверяется, что список cities содержит хотя бы один город. Выражение в that пишут без двойных фигурных скобок.',
    '- ansible.builtin.assert:\n    that:\n      - cities | length > 0'
  ],
  fail_msg: [
    'Сообщение при неудачной проверке assert.',
    'При нуле или отрицательном числе модуль сообщит, какое значение ожидается.',
    '- ansible.builtin.assert:\n    that: seats > 0\n    fail_msg: "Укажи хотя бы одно место"'
  ],
  success_msg: [
    'Сообщение при успешной проверке assert.',
    'Текст появится, если все условия из that выполнены.',
    '- ansible.builtin.assert:\n    that: seats > 0\n    success_msg: "Места есть"'
  ],
  'ansible.builtin.meta': [
    'Управляет ходом выполнения самого плейбука.',
    'Действие flush_handlers запускает накопившиеся обработчики перед следующим шагом.',
    '- ansible.builtin.meta: flush_handlers'
  ],
  // Работа с файлами
  'ansible.builtin.file': [
    'Управляет каталогами, ссылками и свойствами файлов.',
    'Если каталога нет, Ansible создаст его. При повторном запуске с теми же условиями изменения не понадобятся.',
    '- ansible.builtin.file:\n    path: /tmp/demo-notes\n    state: directory'
  ],
  'ansible.builtin.copy': [
    'Записывает файл на узле из готового файла или текста.',
    'Здесь Ansible запишет слово «Привет» в note.txt. Если содержимое уже совпадает, повторной записи не будет.',
    '- ansible.builtin.copy:\n    content: "Привет"\n    dest: /tmp/note.txt'
  ],
  'ansible.builtin.template': [
    'Собирает файл из шаблона Jinja и переменных.',
    'Ansible читает шаблон на контроллере и подставляет значения для каждого узла. Готовый текст попадает по пути dest на этом узле.',
    '- ansible.builtin.template:\n    src: note.txt.j2\n    dest: /tmp/note.txt'
  ],
  'ansible.builtin.stat': [
    'Читает сведения о файле или каталоге без изменений.',
    'После register наличие файла можно проверить через info.stat.exists. Для существующего файла доступны также права и владелец.',
    '- ansible.builtin.stat:\n    path: /tmp/note.txt\n  register: info'
  ],
  'ansible.builtin.lineinfile': [
    'Добавляет или заменяет одну строку в текстовом файле.',
    'В существующем файле Ansible заменит последнюю строку, начинающуюся с COLOR=. Если совпадений нет, добавит строку в конец.',
    '- ansible.builtin.lineinfile:\n    path: /tmp/demo.env\n    regexp: "^COLOR="\n    line: "COLOR=blue"'
  ],
  path: [
    'Путь к файлу или каталогу на узле.',
    'Модуль stat прочитает сведения об указанном файле. В других модулях путь может указывать, где нужно сделать изменение.',
    '- ansible.builtin.stat:\n    path: /tmp/note.txt'
  ],
  state: [
    'Желаемое состояние объекта после выполнения задачи.',
    'Для модуля file значение directory означает, что по этому пути должен быть каталог. Допустимые значения зависят от модуля.',
    '- ansible.builtin.file:\n    path: /tmp/demo-notes\n    state: directory'
  ],
  directory: [
    'Значение state для создания или настройки каталога.',
    'Если папок demo-notes и draft ещё нет, модуль file создаст обе. Готовый каталог и его содержимое сохранятся.',
    '- ansible.builtin.file:\n    path: /tmp/demo-notes/draft\n    state: directory'
  ],
  src: [
    'Путь к исходному файлу для copy или шаблону для template.',
    'По умолчанию copy ищет файл на контроллере. Здесь текст из welcome.txt попадёт в note.txt на целевом узле.',
    '- ansible.builtin.copy:\n    src: welcome.txt\n    dest: /tmp/note.txt'
  ],
  remote_src: [
    'Указывает copy, где искать исходный файл.',
    'При true оба пути относятся к целевому узлу. Здесь уже существующий файл копируется на той же машине под другим именем.',
    '- ansible.builtin.copy:\n    src: /tmp/note.txt\n    dest: /tmp/note.bak\n    remote_src: true'
  ],
  dest: [
    'Путь назначения на узле.',
    'Модуль copy сохранит данные в note.txt. При указании полного имени файла родительский каталог уже должен существовать.',
    '- ansible.builtin.copy:\n    content: "Черновик"\n    dest: /tmp/note.txt'
  ],
  content: [
    'В copy это текст для записи в файл, а в результате uri — тело ответа сервера.',
    'Здесь copy берёт текст прямо из плейбука. Для чтения поля content после успешного запроса uri включи return_content.',
    '- ansible.builtin.copy:\n    content: "Черновик"\n    dest: /tmp/note.txt'
  ],
  mode: [
    'Права доступа к файлу или каталогу.',
    'В «0640» владелец может читать и писать (6), группа только читать (4), остальные не имеют доступа (0). Кавычки сохраняют запись с нулём.',
    '- ansible.builtin.copy:\n    dest: /tmp/note.txt\n    content: "План"\n    mode: "0640"'
  ],
  owner: [
    'Имя владельца файла или каталога.',
    'Чтобы назначить владельцем пользователя analyst, он должен существовать на узле. Для смены владельца обычно нужны права администратора.',
    '- ansible.builtin.file:\n    path: /tmp/note.txt\n    owner: analyst'
  ],
  group: [
    'Группа пользователей, которой принадлежит файл или каталог.',
    'К участникам группы editors будет применяться средняя цифра прав доступа. В этом примере группа сможет читать файл.',
    '- ansible.builtin.file:\n    path: /tmp/note.txt\n    group: editors\n    mode: "0640"'
  ],
  create: [
    'Разрешает lineinfile создать файл, если его ещё нет.',
    'При true модуль запишет первую строку в новый файл. По умолчанию отсутствие файла вызывает ошибку.',
    '- ansible.builtin.lineinfile:\n    path: /tmp/demo.env\n    create: true\n    line: "COLOR=blue"'
  ],
  regexp: [
    'Регулярное выражение для поиска строки по шаблону.',
    'Знак ^ обозначает начало строки. Подойдут и COLOR=red, и COLOR=blue. Строка OLD_COLOR=red не совпадёт.',
    'regexp: "^COLOR="\nline: "COLOR=blue"'
  ],
  line: [
    'Полный текст строки, которую нужно получить в файле.',
    'При совпадении с regexp модуль lineinfile заменит всю найденную строку, включая старое значение цвета.',
    'regexp: "^COLOR="\nline: "COLOR=blue"'
  ],
  validate: [
    'Команда проверки подготовленного файла перед заменой рабочего.',
    'Вместо %s Ansible подставит путь к временному файлу. Если Python обнаружит ошибку в JSON, старый файл сохранится.',
    '- ansible.builtin.template:\n    src: note.json.j2\n    dest: /tmp/note.json\n    validate: python3 -m json.tool %s'
  ],
  // HTTP
  'ansible.builtin.uri': [
    'Отправляет HTTP-запрос и проверяет ответ сервера.',
    'По умолчанию выполняется GET и ожидается код 200. Адрес 127.0.0.1 указывает на машину, где выполняется задача.',
    '- ansible.builtin.uri:\n    url: http://127.0.0.1:8000/info\n  register: reply'
  ],
  url: [
    'Адрес ресурса, к которому обращается модуль uri.',
    'Здесь http задаёт протокол, 127.0.0.1 — текущую машину, 8000 — порт сервера, а /info — путь запроса.',
    '- ansible.builtin.uri:\n    url: http://127.0.0.1:8000/info'
  ],
  return_content: [
    'Просит uri сохранить тело успешного HTTP-ответа.',
    'Проверить сам текст страницы можно через reply.content. Числовой код ответа доступен отдельно в reply.status.',
    '- ansible.builtin.uri:\n    url: http://127.0.0.1:8000/info\n    return_content: true\n  register: reply'
  ],
  use_proxy: [
    'Определяет, учитывать ли настройки прокси при запросе uri.',
    'При false запрос отправляется напрямую, даже если на узле настроен промежуточный сервер.',
    '- ansible.builtin.uri:\n    url: http://127.0.0.1:8000/info\n    use_proxy: false'
  ],
  status_code: [
    'Коды HTTP-ответа, которые модуль uri считает успешными.',
    'В примере подойдёт ответ с данными (200) или без содержимого (204). Для других кодов модуль сообщит об ошибке.',
    '- ansible.builtin.uri:\n    url: http://127.0.0.1:8000/info\n    status_code: [200, 204]'
  ],
  // Поля результатов
  stdout: [
    'Обычный текстовый вывод команды.',
    'Если результат whoami записали в result через register, в result.stdout будет имя пользователя.',
    '- ansible.builtin.debug:\n    var: result.stdout'
  ],
  stdout_lines: [
    'Вывод команды в виде списка строк.',
    'Индекс 0 выбирает первую строку, если вывод не пуст. Весь текст одной строковой переменной хранится в stdout.',
    '- ansible.builtin.debug:\n    var: result.stdout_lines[0]'
  ],
  stderr: [
    'Диагностический вывод команды.',
    'Здесь могут быть ошибки или предупреждения. Успех команды обычно определяют по коду result.rc.',
    '- ansible.builtin.debug:\n    var: result.stderr'
  ],
  rc: [
    'Числовой код завершения программы.',
    'Обычно 0 означает успех. Причину другого кода можно искать в result.stderr или в описании самой команды.',
    '- ansible.builtin.debug:\n    var: result.rc'
  ],
  status: [
    'В результате uri хранит код HTTP-ответа.',
    'Если сервер вернул 200, это означает успешный запрос. Для проверки текста ответа используй reply.content.',
    '- ansible.builtin.debug:\n    var: reply.status'
  ],
  changed: [
    'Признак того, что задача сообщила об изменении на узле.',
    'Если copy записал новый текст, copied.changed обычно равно true. При повторе с тем же текстом и правами будет false.',
    '- ansible.builtin.debug:\n    var: copied.changed'
  ],
  failed: [
    'Признак ошибки в результате задачи.',
    'Если результат сохранён в result, в разделе rescue можно посмотреть, сообщила ли задача об ошибке.',
    '- ansible.builtin.debug:\n    var: result.failed'
  ],
  skipped: [
    'Признак пропущенной задачи.',
    'Если условие when оказалось ложным, Ansible запишет skipped со значением true. У выполненной задачи такого поля может не быть.',
    '- ansible.builtin.debug:\n    var: result.skipped'
  ],
  results: [
    'Список отдельных результатов задачи с циклом loop.',
    'Если весь цикл записали в batch через register, элемент с индексом 0 содержит результат первого запуска.',
    '- ansible.builtin.debug:\n    var: batch.results[0]'
  ],
  attempts: [
    'Число попыток выполнения задачи с until.',
    'Если условие выполнилось со второй попытки, поле attempts сохранённого результата будет равно 2.',
    '- ansible.builtin.debug:\n    var: probe.attempts'
  ],
  exists: [
    'Признак существования пути, который проверил модуль stat.',
    'Если путь отсутствует, info.stat.exists будет равно false. Это позволяет проверить наличие файла до чтения других его свойств.',
    '- ansible.builtin.debug:\n    var: info.stat.exists'
  ],
  pw_name: [
    'Имя владельца в сведениях о файле от модуля stat.',
    'Поле доступно, когда файл существует и система смогла определить имя по номеру владельца.',
    '- ansible.builtin.debug:\n    var: info.stat.pw_name'
  ],
  // Коллекции и INI
  collections: [
    'Список коллекций Ansible.',
    'В requirements.yml он перечисляет, что установить. В самом сценарии collections задаёт, где искать модули по коротким именам.',
    'collections:\n  - name: community.general'
  ],
  version: [
    'В requirements.yml задаёт требуемую версию коллекции.',
    'Для этой записи подойдёт версия 10.0.0 или новее. Ограничение относится к указанной коллекции.',
    'collections:\n  - name: community.general\n    version: ">=10.0.0"'
  ],
  'community.general.ini_file': [
    'Модуль для изменения отдельной настройки INI-файла.',
    'Здесь в разделе [view] появится настройка color со значением blue. Модуль входит в отдельно устанавливаемую коллекцию community.general.',
    '- community.general.ini_file:\n    {path: /tmp/demo.ini, section: view,\n     option: color, value: blue}'
  ],
  section: [
    'Имя раздела INI-файла для модуля ini_file.',
    'В плейбуке имя пишут без скобок. В самом файле настройка color окажется под заголовком [view].',
    'section: view\noption: color\nvalue: blue'
  ],
  option: [
    'Название настройки в выбранном разделе INI-файла.',
    'Здесь color станет ключом слева от знака равенства, а blue — значением справа.',
    'section: view\noption: color\nvalue: blue'
  ],
  value: [
    'Значение, которое ini_file запишет для выбранной настройки.',
    'Пара option и value задаёт строку color = blue в разделе [view].',
    'section: view\noption: color\nvalue: blue'
  ]
}
