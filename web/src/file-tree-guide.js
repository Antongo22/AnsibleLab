import {course} from './course.js'

// Describe the exercise, independent of how far the student has edited the starter.
const objectives={
 '01':'Здесь задача debug выводит сообщение. Попробуй подставить в него имя узла из inventory.',
 '02':'Задача copy задаёт содержимое и права hello.txt. При повторном запуске Ansible сверяет файл с описанием.',
 '03':'Здесь задают release и app_port. Используй их в задаче copy, чтобы записать версию и порт в app/config.env.',
 '04':'Здесь задача lineinfile должна обновить строку PORT в service.env. Значение порта берётся из app_port.',
 '05':'Здесь список services задаёт сервисы. Цикл loop перебирает их, а условие when решает, для каких выполнить задачу.',
 '06':'Здесь заданы переменные для service.j2. Задача template подставляет их в шаблон и сохраняет service.conf.',
 '07':'Ansible собирает сведения о системе. Сохрани результат uname -s через register и сравни его с фактом system.',
 '08':'Задача copy записывает версию в desired.txt. Через notify можно вызвать обработчик, только если файл изменился.',
 '09':'В разделе roles указана роль banner. Ansible найдёт её в roles/banner и выполнит задачи из tasks/main.yml.',
 '10':'Ansible выбирает blue и green из группы web. На каждом узле ping проверяет связь и возможность запустить Python.',
 '11':'Ansible выполняет одну задачу copy на двух узлах. В region.env каждого узла должны попасть его значения region и weight.',
 '12':'По SSH Ansible входит как student. Для создания /opt/ith-lab и файла policy.txt нужны права root, их запрашивают через become.',
 '13':'Ansible проверяет конфигурацию Nginx перед заменой. flush_handlers запускает ожидающие обработчики до запроса к /status.',
 '14':'Ansible проверяет версию в block. При ошибке он переходит к rescue, а в always можно записать итог обоих вариантов в verdict.txt.',
 '15':'Здесь выбирают узлы и подключают роль site. Задай поочерёдное обновление, чтобы Ansible проверил первый сайт до перехода ко второму.'
}

const project={
 'AnsibleLab':['Корень проекта','Отсюда тренажёр запускает Ansible. В work лежат файлы твоего урока, рядом показаны настройки и список узлов для запуска.','./lab web'],
 'work':['Твои задания','Редактор сохраняет правки в папку с номером урока. При запуске тренажёр передаёт Ansible путь к плейбуку этого урока.'],
 'inventory.yml':['Локальный список узлов','Ansible находит здесь localhost. Параметр local означает, что задачи выполняются на компьютере, где запущен тренажёр, без SSH.','ansible_connection: local'],
 'tools':['Инструменты тренажёра','Здесь лежит отдельный плейбук для опыта с настройками. Тренажёр запускает его по кнопке «Опыт с ansible.cfg».','tools/config_demo.yml'],
 'tools/config_demo.yml':['Проверка настроек','Ansible прогнозирует замену LOG=info на LOG=debug без записи на диск. Параметр always в секции [diff] определяет, увидишь ли ты разницу.','--check → прогноз изменений'],
 'compose.yaml':['Описание стенда для Docker','Docker Compose создаёт два контейнера и назначает каждому свой порт для SSH. Тренажёр записывает порты в список узлов для Ansible.','compose.yaml → .state/hosts.yml'],
 '.state':['Данные стенда','Тренажёр создаёт здесь список узлов при запуске стенда. Ansible получает путь к этому списку через параметр -i.','-i .state/hosts.yml'],
 '.state/hosts.yml':['Список узлов для SSH','По строке hosts: web Ansible выбирает blue и green. Адрес 127.0.0.1 у них общий, а порт SSH в ansible_port у каждого свой. До запуска стенда здесь показан пример без портов.','web → blue, green']
}

const lessonFiles={
 'ansible.cfg':['Настройки урока 04','Тренажёр проверяет настройки и передаёт Ansible их временную копию. forks ограничивает число параллельных процессов, а always в [diff] управляет показом изменений.','ANSIBLE_CONFIG → копия ansible.cfg'],
 'group_vars':['Переменные групп','Ansible ищет здесь файл с именем группы из inventory. Его значения доступны каждому узлу группы.','web → group_vars/web.yml'],
 'group_vars/web.yml':['Общие значения для web','Ansible берёт отсюда region и weight для blue и green. Если у узла есть своё значение weight, оно заменяет общее только для него.','web.yml → blue, green'],
 'host_vars':['Переменные отдельных узлов','Ansible ищет здесь файл по имени узла в inventory. Для этого узла значения из файла имеют приоритет над одноимёнными значениями группы.','green → host_vars/green.yml'],
 'host_vars/green.yml':['Настройки только для green','Задай здесь weight для green. Ansible возьмёт region из группы web. Для blue оба значения останутся групповыми.','group_vars/web.yml → host_vars/green.yml'],
 'templates':['Шаблоны плейбука','Модуль template ищет здесь исходный файл по имени из src. Ansible подставляет значения переменных и записывает результат по пути из dest.'],
 'templates/service.j2':['Шаблон конфигурации сервиса','Ansible берёт release, upstreams и debug_mode из main.yml. Имена blue и green здесь просто строки списка. Файл создаётся на localhost.','service.j2 → service.conf'],
 'templates/nginx.conf.j2':['Шаблон настроек Nginx','Модуль template подставляет имя узла и версию в ответ /status. Перед заменой файла Ansible проверяет новую конфигурацию командой nginx -t.','nginx.conf.j2 → /etc/nginx/nginx.conf'],
 'roles':['Роли плейбука','Когда плейбук подключает роль по имени, Ansible ищет здесь одноимённую папку. Внутри собраны её переменные, задачи и шаблоны.'],
 'roles/banner':['Роль banner','Ansible загружает заголовок из defaults и выполняет задачи из tasks. Цель роли — собрать приветствие для текущего узла.','roles: [banner]'],
 'roles/site':['Роль site','При подключении роли Ansible загружает её переменные и обработчики, затем выполняет задачи установки и проверки сайта на выбранных узлах.','roles: [site]']
}

const roleFiles={
 'defaults':['Значения по умолчанию','При подключении роли Ansible читает defaults/main.yml. В плейбуке можно задать переменную с тем же именем и изменить её значение для этого запуска.'],
 'tasks':['Задачи роли','При подключении роли Ansible начинает с tasks/main.yml. Узлы для этих задач уже выбраны через hosts в основном плейбуке.'],
 'handlers':['Обработчики роли','Ansible загружает обработчики из handlers/main.yml. Когда задача меняет состояние, notify ставит названный обработчик в очередь.'],
 'handlers/main.yml':['Перечитывание настроек Nginx','Здесь описана команда перезагрузки конфигурации. Если шаблон изменился, notify ставит обработчик в очередь, а flush_handlers запускает его до проверки сайта.','notify: Перечитать Nginx'],
 'templates':['Шаблоны роли','В задачах этой роли модуль template ищет файл из src в её папке templates. Для каждого узла Ansible подставляет его переменные и записывает результат по пути dest.'],
 'templates/banner.j2':['Шаблон приветствия','Модуль template подставляет заголовок title из переменных роли и имя текущего узла inventory_hostname. Готовый текст попадает в banner.txt.','banner.j2 → banner.txt'],
 'templates/nginx.conf.j2':['Настройки сайта','Модуль template создаёт на каждом узле конфигурацию Nginx. Она задаёт порт 8080, папку сайта /srv/www и ответ /status с именем узла и версией.','nginx.conf.j2 → /etc/nginx/nginx.conf'],
 'templates/index.html.j2':['Главная страница сайта','Модуль template подставляет имя узла и версию release в HTML. Nginx отдаёт готовый файл при запросе к / на этом узле.','index.html.j2 → /srv/www/index.html']
}

export function describeTreePath(path,lesson){
 const root='work/'+lesson,remote=Number(lesson)>=10
 if(path==='ansible.cfg'){
  const inventory=remote?'.state/hosts.yml':'inventory.yml'
  return ['Общие настройки Ansible','Отсюда Ansible берёт настройки SSH и путь к списку узлов по умолчанию. Указанный при запуске параметр -i имеет приоритет над строкой inventory. В этом уроке тренажёр передаёт такой путь.','-i '+inventory]
 }
 if(path===root)return ['Урок '+lesson+' · '+course[Number(lesson)-1][0],'При нажатии «Запустить» тренажёр передаёт Ansible основной плейбук из этой папки. В нём hosts выбирает '+(remote?'группу web из .state/hosts.yml.':'localhost из inventory.yml.'),root+'/main.yml']
 if(!path.startsWith(root+'/'))return project[path]
 const name=path.slice(root.length+1)
 if(name==='main.yml')return ['Основной плейбук урока '+lesson,objectives[lesson],remote?'hosts: web':'hosts: localhost']
 if(lessonFiles[name])return lessonFiles[name]
 const [,role,file]=name.match(/^roles\/(banner|site)\/(.+)$/)||[]
 if(file==='defaults/main.yml'){
  const variable=role==='site'?'release':'title'
  return ['Переменная '+variable,'Отсюда Ansible берёт '+(role==='site'?'версию сайта для обоих шаблонов':'заголовок для banner.j2')+' по умолчанию. Если передать другое значение при запуске, оно заменит исходное только на этот раз.','{{ '+variable+' }}']
 }
 if(file==='tasks/main.yml')return ['Задачи роли '+role,role==='site'
  ?'Ansible выполняет задачи по порядку на каждом выбранном узле. Здесь готовят /srv/www, устанавливают настройки Nginx и проверяют сайт.'
  :'Ansible выполняет этот список задач при подключении banner. Здесь нужно вызвать template, чтобы создать banner.txt из шаблона роли.',
  role==='site'?'src: nginx.conf.j2':'src: banner.j2']
 return roleFiles[file]
}
