// Each case contains its own starting state, so the order of selection does not matter.
const item=(label,name,code,[first,last],out,why)=>({
 label,name,code,mark:Array.from({length:last-first+1},(_,i)=>first+i),out,why
})

const message=(host,value)=>`- hosts: ${host}
  gather_facts: false
  tasks:
    - ansible.builtin.debug:
        msg: "Цель — ${value}"`

const permissions=(actual,wanted)=>`# hello.txt уже содержит строку ready
# Права до запуска
# ${actual}

ansible.builtin.copy:
  dest: "{{ lab_dir }}/hello.txt"
  content: "ready\\n"
  mode: "${wanted}"`

const config=(before,version,port,constant=false)=>`# До запуска в файле
# ${before}

# Переменные этого запуска
release: ${version}
app_port: ${port}

# Фрагмент параметров copy
content: |
  BUILD={{ release }}
  LISTEN=${constant?'8000':'{{ app_port }}'}`

const findLine=(old,pattern,target)=>`# service.env до замены
NAME=api
PORT=${old}
DB_PORT=5432

# Параметры lineinfile
regexp: '${pattern}'
line: "PORT=${target}"`

const selectServices=(api,mail,web)=>`services:
  - {name: api, port: 8000, enabled: ${api}}
  - {name: mail, port: 8025, enabled: ${mail}}
  - {name: web, port: 8080, enabled: ${web}}

# Фрагмент задачи записи
loop: "{{ services }}"
when: item.enabled`

const nodes=(list,debug)=>`{% set nodes = ${list} %}
{% set debug = ${debug} %}
{% for node in nodes %}
peer={{ node }}:8080
{% endfor %}
{% if debug %}
trace=on
{% endif %}`

const kernel=(system,flag)=>`# ansible_facts['system'] = ${system}
- ansible.builtin.command: uname ${flag}
  register: result
  changed_when: false

- ansible.builtin.assert:
    that:
      - result.rc == 0
      - result.stdout == ansible_facts['system']`

const notify=(before,active,target)=>`# До запуска
# desired.txt = ${before}
# active.txt  = ${active}

# Задача записи версии
ansible.builtin.copy:
  dest: "{{ lab_dir }}/desired.txt"
  content: "${target}\\n"
notify: Применить версию

# Обработчик «Применить версию»
# копирует desired.txt в active.txt`

const role=(title,extra)=>`# roles/header/defaults/main.yml
title: ${title}

# roles/header/tasks/main.yml
- ansible.builtin.template:
    src: header.j2
    dest: "{{ playbook_dir }}/header.txt"

# roles/header/templates/header.j2
{{ title }} | {{ inventory_hostname }}
# Запуск ${extra}`

const names=(alias,host,port)=>`# Узел в inventory
${alias}:
  ansible_host: 127.0.0.1
  ansible_port: ${port}

# Ответы этого узла
ping: pong
hostname: ${host}

# node.txt хранит два имени через =
# Сначала имя в inventory, затем имя ОС`

const region=(group,green,extra)=>`# group_vars/web.yml
region: ${group}
weight: 10

# host_vars/green.yml
${green}

# Параметры запуска
${extra}`

const access=(folder,file)=>`# Права, владелец, группа, имя
${folder}  root  student  /opt/demo
${file}  root  student  /opt/demo/info

# Чтение без повышения прав
- ansible.builtin.command: id -un
  changed_when: false
- ansible.builtin.command: cat /opt/demo/info
  changed_when: false`

const status=(node,version,response)=>`# Узел и ожидаемая версия
inventory_hostname: ${node}
release: ${version}

# Адрес внутри узла
url: http://127.0.0.1:8080/status

# Ответ Nginx
status: 200
content: "${response}\\n"`

const verdict=(candidate,previous)=>`# verdict.txt до запуска
# ${previous}

candidate: ${candidate}

# Проверка в block
- ansible.builtin.assert:
    that: candidate == 'stable'

# rescue обрабатывает отказ
# always сохраняет итог в verdict.txt`

const rollout=(blue,green,release,expect)=>`# Версии до запуска
# blue = ${blue}, green = ${green}

serial: 1
order: sorted
any_errors_fatal: true

# Версия для публикации
release: ${release}
# Проверка GET / на blue ждёт
# <h1>blue / ${expect}</h1>`

export const lessonDemos={
 '01':{
  lead:'Какое имя окажется в сообщении? Сравни два узла и предскажи, что изменится, если убрать подстановку.',
  notes:'В журнале имя узла стоит в квадратных скобках. Внутри msg его можно получить из inventory_hostname. В примерах доступны две цели, localhost и blue. Сравни имя в журнале с текстом сообщения.',
  cases:[
   item('Локально','Плейбук для localhost',message('localhost','{{ inventory_hostname }}'),[1,1],
    'ok: [localhost]\nЦель — localhost',
    'Ansible подставляет имя из списка узлов. Сейчас выбрана цель localhost.'),
   item('Узел blue','Тот же плейбук для blue',message('blue','{{ inventory_hostname }}'),[1,1],
    'ok: [blue]\nЦель — blue',
    'Изменилось только поле hosts. Выражение в msg получило имя новой цели.'),
   item('Без подстановки','Постоянный текст в msg',message('blue','localhost'),[5,5],
    'ok: [blue]\nЦель — localhost',
    'На blue успешно напечатан неверный текст. Без скобок Ansible оставляет слово как есть.')
  ]
 },
 '02':{
  lead:'Текст hello.txt совпадает с заданным. Предскажи, когда изменятся права, и сравни первый запуск с повтором.',
  notes:'В выводе прав первая тройка относится к владельцу, вторая к группе, третья к остальным. Сравни разрешения у группы до и после записи. Отдельно проверь, нужно ли менять текст.',
  cases:[
   item('Было 0644','hello.txt · убрать лишнее чтение',permissions('-rw-r--r--','0640'),[3,3],
    'changed=1\n-rw-r-----  hello.txt\nready',
    'Владелец и группа сохраняют доступ. Остальные теряют право читать файл.'),
   item('Только владелец','hello.txt · ограничить доступ',permissions('-rw-r-----','0600'),[8,8],
    'changed=1\n-rw-------  hello.txt\nready',
    'Средняя цифра стала нулём. Даже участники группы больше не смогут читать файл.'),
   item('Повтор','hello.txt · те же права',permissions('-rw-------','0600'),[3,3],
    'changed=0\n-rw-------  hello.txt\nready',
    'И текст, и права уже совпадают. Модулю copy нечего исправлять.')
  ]
 },
 '03':{
  lead:'Какие строки изменятся при смене версии и порта? Сравни результат подстановки с вариантом, где порт записан числом.',
  notes:'Папка для файла уже создана. В первой части показаны прежние значения, затем входные данные и фрагмент copy. Сравни оба поля. В конце проверь, что изменит точный повтор.',
  cases:[
   item('Новые данные','settings.env · запись двух полей',config('BUILD=v1, LISTEN=8000','v2',9000),[5,6],
    'BUILD=v2\nLISTEN=9000',
    'Оба выражения читают новые параметры. Файл обновится один раз (changed=1).'),
   item('Постоянный порт','settings.env · опечатка в шаблоне',config('BUILD=v1, LISTEN=8000','v2',9000,true),[11,11],
    'BUILD=v2\nLISTEN=8000',
    'Отчёт покажет changed=1 из-за версии. Вторая строка не использует app_port, поэтому порт остался прежним.'),
   item('Повтор','settings.env · те же значения',config('BUILD=v2, LISTEN=9000','v2',9000),[1,2],
    'BUILD=v2\nLISTEN=9000',
    'После подстановки получился тот же файл. Оба параметра уже применены (changed=0).')
  ]
 },
 '04':{
  lead:'Какой из двух портов заменит lineinfile? Предскажи результат для каждого правила и сравни строки после второй смены порта.',
  notes:'Сравни весь service.env до и после записи. Строка NAME=api остаётся на месте. Модуль заменяет последнее совпадение. Как найти начало строки с нужным ключом и разрешить смену номера порта?',
  cases:[
   item('Первый порт','service.env · первое обновление',findLine(3000,'^PORT=3000$',8080),[7,7],
    'NAME=api\nPORT=8080\nDB_PORT=5432',
    'Поиск по точному старому значению пока сработал. Строка с портом базы не изменилась.'),
   item('Второй порт','service.env · то же правило',findLine(8080,'^PORT=3000$',9090),[3,3],
    'NAME=api\nPORT=8080\nDB_PORT=5432\nPORT=9090',
    'Строки PORT=3000 больше нет. Новое значение добавилось в конец, и порт задвоился.'),
   item('Без начала','service.env · поиск внутри строки',findLine(8080,'PORT=',9090),[7,7],
    'NAME=api\nPORT=8080\nPORT=9090',
    'Фрагмент PORT= есть и в DB_PORT=. Из-за последнего совпадения потерян порт базы.')
  ]
 },
 '05':{
  lead:'Какие файлы появятся в пустой папке? Сравни три списка и предскажи, для каких записей задача будет пропущена.',
  notes:'Один проход цикла рассматривает один сервис. Для включённого сервиса имя файла состоит из имени и окончания .port, внутри хранится номер порта. Строка skipping отмечает пропуск в журнале.',
  cases:[
   item('Без почты','Список сервисов и условие',selectServices(true,false,true),[3,3],
    'api.port → 8000\nskipping → mail\nweb.port → 8080',
    'Для mail условие ложно. Цикл переходит к web и создаёт второй файл.'),
   item('Только почта','Список сервисов и условие',selectServices(false,true,false),[2,4],
    'skipping → api\nmail.port → 8025\nskipping → web',
    'У каждой записи своё значение enabled. В этом списке подходит только mail.'),
   item('Все включены','Список сервисов и условие',selectServices(true,true,true),[2,4],
    'api.port → 8000\nmail.port → 8025\nweb.port → 8080',
    'Все три проверки истинны. Значения item.name и item.port меняются на каждом проходе.')
  ]
 },
 '06':{
  lead:'Сколько строк появится в файле? Сравни список из двух узлов с одним узлом и предскажи, где окажется общая строка отладки.',
  notes:'В шаблоне set задаёт исходные данные. Цикл for печатает адреса в порядке списка. Условие if проверяется после endfor, поэтому число строк отладки не зависит от числа узлов.',
  cases:[
   item('Два узла','peers.j2 · отладка выключена',nodes("['blue', 'green']",false),[1,2],
    'peer=blue:8080\npeer=green:8080',
    'Два элемента дают две строки. При debug=false блок if пропускается.'),
   item('С отладкой','peers.j2 · тот же список',nodes("['blue', 'green']",true),[6,8],
    'peer=blue:8080\npeer=green:8080\ntrace=on',
    'Цикл уже завершился. Строка trace=on появляется один раз после обоих адресов.'),
   item('Один узел','peers.j2 · новый список',nodes("['canary']",true),[1,2],
    'peer=canary:8080\ntrace=on',
    'Цикл теперь делает один проход. Отладка включена, и общая строка остаётся последней.')
  ]
 },
 '07':{
  lead:'Какую команду примет проверка? Сравни имя ядра и его версию. Предскажи, дойдёт ли выполнение до записи kernel.txt.',
  notes:'В первой строке указан факт, собранный на этой машине. В результате показаны поля команды и исход следующего шага. Файл записывается только после успешной проверки обоих условий.',
  cases:[
   item('Linux','Linux · сравнение с фактом',kernel('Linux','-s'),[2,2],
    'rc=0, stdout=Linux\nkernel.txt → Linux',
    'Имя ядра совпало с фактом system. Следующая задача может записать строку Linux.'),
   item('macOS','macOS · тот же запрос',kernel('Darwin','-s'),[1,2],
    'rc=0, stdout=Darwin\nkernel.txt → Darwin',
    'На macOS оба источника сообщают Darwin. В проверке нет привязки к одной ОС.'),
   item('Флаг -r','Linux · другая характеристика',kernel('Linux','-r'),[2,2],
    'rc=0, stdout=6.8.0-52-generic\nassert → failed\nЗапись пропущена',
    'Команда успешно вернула выпуск ядра. Это значение не равно имени Linux.')
  ]
 },
 '08':{
  lead:'Сработает ли обработчик? Сравни версии в двух файлах до запуска и предскажи их содержимое после выполнения задач.',
  notes:'Файл desired.txt хранит нужную версию, active.txt показывает применённую. Уведомление зависит от изменения первого файла. Проверь, что произойдёт при ручной правке только второго.',
  cases:[
   item('Новая версия','Задача и действие обработчика',notify('v1','v1','v2'),[8,9],
    'RUNNING HANDLER [Применить версию]\ndesired.txt → v2\nactive.txt → v2',
    'Запись v2 изменила desired.txt. Обработчик получил уведомление и обновил активную копию.'),
   item('Точный повтор','Задача и действие обработчика',notify('v2','v2','v2'),[2,3],
    'changed=0\ndesired.txt → v2\nactive.txt → v2',
    'Первая задача нашла нужную версию. Уведомления нет, оба файла остались прежними.'),
   item('Старая копия','Задача и действие обработчика',notify('v2','v1','v2'),[3,3],
    'changed=0\ndesired.txt → v2\nactive.txt → v1',
    'В active.txt осталась v1. Первая задача проверяет только desired.txt и не вызывает обработчик.')
  ]
 },
 '09':{
  lead:'Что напечатает роль на localhost? Сравни заголовок по умолчанию с переданным при запуске и предскажи содержимое header.txt.',
  notes:'В примере показаны три файла роли header. Сначала найди значение title, затем имя шаблона в задаче и место подстановки. Параметр запуска действует только в выбранном варианте.',
  cases:[
   item('По умолчанию','Роль header · фрагменты файлов',role('API','без параметров'),[1,2],
    'API | localhost',
    'Значение API взято из defaults. Имя узла вторая подстановка получает из inventory.'),
   item('С параметром','Роль header · фрагменты файлов',role('API','с -e title=Worker'),[11,11],
    'Worker | localhost',
    'Значение из -e имеет приоритет. Шаблон и файл defaults остались прежними.'),
   item('Новый заголовок','Роль header · фрагменты файлов',role('Storage','без параметров'),[1,2],
    'Storage | localhost',
    'Изменён только файл defaults. Без параметров роль использует новый исходный заголовок.')
  ]
 },
 '10':{
  lead:'Проверь, откуда взялись обе части строки в node.txt. Какие имена совпадут? Сравни ответы двух узлов и вариант с псевдонимом.',
  notes:'Ответ pong подтверждает подключение. Имена в inventory и внутри Linux могут различаться. В третьем варианте для узла blue изменено только имя в списке. Номера портов взяты для примера.',
  cases:[
   item('Узел blue','Подключение и результат hostname',names('blue','blue',2201),[2,4],
    'blue=blue',
    'На порту 2201 отвечает первый сервер. Его системное имя совпадает с именем в inventory.'),
   item('Узел green','Подключение и результат hostname',names('green','green',2202),[2,4],
    'green=green',
    'Тот же адрес и другой порт ведут на второй сервер. У этого узла свой файл node.txt.'),
   item('Псевдоним','Узел blue под новым именем',names('primary','blue',2201),[2,2],
    'primary=blue',
    'Первое имя пришло из inventory. Внутри Linux команда hostname по-прежнему выводит blue.')
  ]
 },
 '11':{
  lead:'Что унаследуют blue и green от группы web? Сравни два веса и предскажи, что изменит передача нового региона.',
  notes:'Оба узла входят в web. Под именем каждого узла показаны две строки его файла region.env. Пустой словарь {} означает, что собственных настроек у green пока нет.',
  cases:[
   item('Только группа','Настройки web и green',region('classroom','{}','# нет'),[1,3],
    'blue · region.env\nREGION=classroom\nWEIGHT=10\ngreen · region.env\nREGION=classroom\nWEIGHT=10',
    'У обоих узлов действуют настройки группы. У green нет индивидуальных значений.'),
   item('Вес green','Настройки web и green',region('classroom','weight: 30','# нет'),[5,6],
    'blue · region.env\nREGION=classroom\nWEIGHT=10\ngreen · region.env\nREGION=classroom\nWEIGHT=30',
    'У green задан свой вес. Общий регион остаётся доступен обоим узлам.'),
   item('Другой регион','Настройки web и green',region('classroom','weight: 30','-e region=test'),[8,9],
    'blue · region.env\nREGION=test\nWEIGHT=10\ngreen · region.env\nREGION=test\nWEIGHT=30',
    'Параметр запуска заменяет только region. Для веса остаются прежние источники.')
  ]
 },
 '12':{
  lead:'Сможет ли student прочитать файл? Сравни права группы на папку и на сам файл. Предскажи результат чтения без прав root.',
  notes:'Файл содержит слово ready. Пользователь student входит в одноимённую группу, а оба объекта принадлежат root. Читай среднюю тройку прав сначала у каталога, затем у файла.',
  cases:[
   item('Доступ есть','Права и задачи проверки',access('drwxr-x---','-rw-r-----'),[2,3],
    'student\nready',
    'У группы есть x для прохода по каталогу и r для чтения файла. Повышение прав не нужно.'),
   item('Без прохода','Права и задачи проверки',access('drwxr-----','-rw-r-----'),[2,2],
    "student\ncat: can't open '/opt/demo/info': Permission denied",
    'Группа может увидеть список имён, но без x у каталога открыть файл по имени нельзя.'),
   item('Без чтения','Права и задачи проверки',access('drwxr-x---','-rw-------'),[3,3],
    "student\ncat: can't open '/opt/demo/info': Permission denied",
    'К каталогу доступ есть. У самого файла право чтения осталось только у root.')
  ]
 },
 '13':{
  lead:'Какой ответ подтвердит выпуск? Предскажи, когда проверка /status закончится, а когда потребуется ещё одна попытка.',
  notes:'Модуль uri запрашивает адрес внутри текущего узла. Проверка ждёт код 200 и текст из имени узла и версии. Фильтр trim убирает перевод строки в конце. Здесь показана одна попытка.',
  cases:[
   item('Старая версия','blue · ответ после обновления',status('blue','v2','blue v1'),[9,10],
    '200\nblue v1\nНужен повтор',
    'Сайт доступен, но отвечает прежней версией. Nginx ещё может перечитывать настройки.'),
   item('После повтора','blue · следующая попытка',status('blue','v2','blue v2'),[9,10],
    '200\nblue v2\nПроверка пройдена',
    'Код, имя узла и версия совпали. Условие until выполнено, запросы можно завершить.'),
   item('Второй узел','green · тот же адрес внутри узла',status('green','v2','green v2'),[2,3],
    '200\ngreen v2\nПроверка пройдена',
    'Адрес 127.0.0.1 на green ведёт к самому green. Для этого ответа верным будет имя green.')
  ]
 },
 '14':{
  lead:'Предскажи решение для каждого кандидата. Сравни содержимое verdict.txt и число обработанных ошибок после повтора.',
  notes:'Когда assert завершается ошибкой, rescue назначает решение об отказе. При успехе решение принимается в block. Запись файла в always происходит в обоих случаях. Сравни новое решение со старым.',
  cases:[
   item('Отказ','Кандидат и условие допуска',verdict('bad','accepted'),[4,4],
    'rescued=1  failed=0\nverdict.txt → rejected\nchanged=1',
    'Проверка отклонила bad. Ветка rescue обработала ошибку, а always обновила прежнее решение.'),
   item('Повтор отказа','Кандидат и условие допуска',verdict('bad','rejected'),[1,2],
    'rescued=1  failed=0\nverdict.txt → rejected\nchanged=0',
    'Проверка снова отклонила версию. В файле уже записано то же решение, менять его не нужно.'),
   item('Допуск','Кандидат и условие допуска',verdict('stable','rejected'),[4,4],
    'rescued=0  failed=0\nverdict.txt → accepted\nchanged=1',
    'Условие выполнено. Ветка rescue пропущена, а always записала новое решение.')
  ]
 },
 '15':{
  lead:'Предскажи, до какого узла дойдёт выпуск. Сравни обычное обновление, сбой проверки главной страницы и явный возврат версии.',
  notes:'Порядок sorted ставит blue первым. На каждом узле новая страница записывается до запроса к пути /. Сравни HTML обеих страниц после запуска. При сбое показан итог после всех попыток.',
  cases:[
   item('Выпуск v2','Два узла · по одному за раз',rollout('v1','v1','v2','v2'),[9,11],
    '<h1>blue / v2</h1>\n<h1>green / v2</h1>',
    'Проверка blue прошла. Ansible обновил green. Повтор с v2 оставит обе страницы прежними.'),
   item('Сбой на blue','Проверка ждёт другую версию',rollout('v1','v1','v2','v3'),[9,11],
    '<h1>blue / v2</h1>\n<h1>green / v1</h1>\nblue → failed',
    'На blue записана v2, а проверка ждала v3. После ошибки до green выполнение не дошло.'),
   item('Вернуть v1','Новый запуск после ошибки',rollout('v2','v1','v1','v1'),[1,2],
    '<h1>blue / v1</h1>\n<h1>green / v1</h1>',
    'Отдельный запуск вернул v1 на blue. На green нужная страница уже была установлена.')
  ]
 }
}
