import {slide,code,demo} from './slide.js'

// https://docs.ansible.com/projects/ansible/latest/inventory_guide/connection_details.html
// https://man.openbsd.org/ssh  https://man.openbsd.org/ssh-keygen  https://man.openbsd.org/ssh-add
const walk=(name,text,steps)=>({type:'walk',name,text,steps})

export const keys=[
 slide('Как Ansible подключается по SSH',
  'SSH позволяет запускать команды на другой машине по защищённому соединению. Выбери узел и пройди четыре шага от hosts: web до ответа pong.',
  {type:'sshRoute'},
  'Контроллер запускает клиент SSH на ноутбуке. Служба sshd в контейнере принимает соединение. Порты в примере условные.',
  'Почему ключ сервера проверяют до входа пользователя?',
  'Сначала клиент убеждается, что попал на нужный сервер. Затем сервер проверяет право пользователя на вход.'),
 slide('Создаём ключ для своей машины',
  'Для своей виртуальной машины открой терминал в AnsibleLab. Выбери свободное имя для обоих файлов. На вопрос Overwrite ответь n. Для blue и green всё готовит ./lab up.',
  walk('Ноутбук · Bash или Zsh',`source .venv/bin/activate
mkdir -p ~/ansible-ssh-course
cd ~/ansible-ssh-course
mkdir -p ~/.ssh
ssh-keygen -t ed25519 \\
  -C "ansible-class" \\
  -f ~/.ssh/ansible_course`,[
   [1,1,'Включаем окружение курса, чтобы из этого терминала можно было вызвать ansible.'],
   [2,3,'Создаём папку в домашнем каталоге и выходим из проекта. Так его ansible.cfg не повлияет на подключение.'],
   [4,4,'~ означает домашнюю папку. Внутри неё mkdir -p создаст каталог .ssh, если его ещё нет.'],
   [5,6,'-t выбирает тип ключа Ed25519. -C добавляет комментарий. Обратная косая черта продолжает команду на следующей строке.'],
   [7,7,'-f задаёт имя закрытого ключа. Для открытой части ssh-keygen добавит .pub. Задай парольную фразу и введи её повторно.']
  ]),
  'В ~/.ssh появятся два файла. Закрытый ansible_course оставь на ноутбуке. На сервер передают ansible_course.pub. Парольная фраза защищает закрытый ключ и вводится локально. При вводе символов не видно.',
  'Какой файл можно передать администратору?',
  'Только ansible_course.pub. Закрытый ключ и его парольную фразу храни у себя.'),
 slide('Даём доступ пользователю student',
  'На ноутбуке подставь адрес своей ВМ. При первом входе сверь отпечаток сервера. Адрес 192.0.2.10 условный. Вводи команды по очереди.',
  walk('Ноутбук · установка ключа и агент',`ssh-copy-id -i ~/.ssh/ansible_course.pub \\
  -p 22 student@192.0.2.10

ssh-agent bash
ssh-add -t 1h ~/.ssh/ansible_course`,[
   [1,1,'ssh-copy-id добавит открытый ключ в ~/.ssh/authorized_keys пользователя student на сервере. Для этого нужен действующий доступ.'],
   [2,3,'-p задаёт порт, до @ стоит имя пользователя, после него адрес. Если вход разрешён по паролю, введи пароль учётной записи student.'],
   [4,4,'ssh-agent bash запускает отдельную оболочку Bash с агентом. Выполняй следующие команды внутри неё.'],
   [5,5,'Введи парольную фразу закрытого ключа. Агент будет подписывать запросы SSH до одного часа. Флаг -t ограничивает время.']
  ]),
  'Если парольный вход закрыт или ssh-copy-id недоступен, передай .pub администратору для установки и начни с ssh-agent bash. Новая пара сама по себе доступа к серверу не даёт.',
  'Почему для ssh-copy-id и ssh-add указаны разные файлы?',
  'На сервер добавляем открытый .pub. Локальному агенту нужен закрытый ключ, чтобы подписывать запросы.')
]

const login={
 'Пароль':[
  'ansible -i course.yml web -m ping -k',
  'Если сервер разрешает вход по паролю, -k (или --ask-pass) запросит его в терминале. Не записывай пароль в inventory.'],
 'Ключ':[
  'ansible -i course.yml web -m ping \\\n  --private-key ~/.ssh/ansible_course',
  'Путь к закрытому ключу можно задать при запуске. Серверу нужна открытая часть в authorized_keys. Для ключа с парольной фразой подключи агент.'],
 'Ключ и агент':[
  'ssh-agent bash\nssh-add -t 1h ~/.ssh/ansible_course\nansible -i course.yml web -m ping',
  'В новой оболочке ssh-add запрашивает парольную фразу ключа. Агент подписывает запросы на ноутбуке. Пароль сервера для этого не нужен.']
}
export const methods=slide('Пароль или ключ?',
 'В AnsibleLab доступ по ключу уже настроен. Для своей машины выбери способ входа. Во всех трёх примерах узел и пользователь заданы в course.yml.',
 {type:'experiment',label:'Вход на свою машину',values:Object.keys(login),run:key=>login[key],resultLabel:'Команды на ноутбуке'},
 'Здесь в course.yml ещё нет пути к ключу. Позже добавим ansible_ssh_private_key_file. Флаг -K с большой буквой запрашивает пароль для повышения прав после входа, например через sudo. Само повышение включает -b.',
 'Какой пароль ожидает ansible с флагом -k?',
 'Пароль пользователя на сервере. Парольную фразу ключа вводят на ноутбуке при добавлении ключа в агент.')

export const fingerprint=slide('Сначала проверяем сервер',
 'Отпечаток — короткая запись ключа. Получи его через доверенную консоль своей виртуальной машины (ВМ) или у администратора.',
 code('В консоли сервера · ключ Ed25519',`ssh-keygen -l -f /etc/ssh/ssh_host_ed25519_key.pub`),
 'Флаг -l выводит отпечаток ключа из файла после -f. При первом подключении с ноутбука сравни тип и всю строку SHA256 с проверенными данными. Только при совпадении ответь yes. Клиент запишет ключ в ~/.ssh/known_hosts.',
 'Что делать при несовпадении отпечатков?',
 'Останови подключение. Проверь адрес, порт, тип ключа и уточни отпечаток у владельца сервера. Не отключай проверку.')

export const machine=slide('Переносим параметры SSH в inventory',
 'Сохрани этот список на ноутбуке в ~/ansible-ssh-course/course.yml. Замени учебный адрес 192.0.2.10 адресом своей машины.',
 walk('course.yml · отдельный сервер',`web:
  hosts:
    demo:
      ansible_host: 192.0.2.10
      ansible_port: 22
      ansible_user: student
      ansible_ssh_private_key_file: ~/.ssh/ansible_course
      ansible_python_interpreter: /usr/bin/python3`,[
  [1,3,'У группы web один узел с именем demo. При hosts: web и hosts: demo задачи здесь попадут на один и тот же сервер.'],
  [4,5,'SSH подключится к адресу ansible_host и порту ansible_port. В команде ssh номер порта указывают после -p.'],
  [6,6,'ansible_user задаёт учётную запись на сервере. В команде SSH это часть student перед знаком @.'],
  [7,7,'Путь к закрытому ключу на ноутбуке соответствует ssh -i. Клиент может использовать этот ключ через запущенный агент.'],
  [8,8,'Путь к Python на сервере. Проверь его там командой command -v python3. Для этой ВМ используем /usr/bin/python3.']
 ]),
 'Для этой машины Ansible по умолчанию использует SSH. В плейбуке достаточно выбрать web. На стенде другие порты, путь к Python и ключ, их уже записал ./lab up в .state/hosts.yml.',
 'Что указывает -i в команде ansible -i course.yml web --list-hosts?',
 'Файл inventory. Путь к ключу SSH берётся из настроек узла внутри этого файла.')

export const checks=slide('Проверяем вход, имя и Python',
 'В той же оболочке на ноутбуке проверь вход по ключу. Затем выбери группу из course.yml и запусти модуль ping.',
 {...demo([
  {command:'ssh -i ~/.ssh/ansible_course -o IdentitiesOnly=yes -p 22 student@192.0.2.10 whoami',output:'student'},
  {command:'ansible -i course.yml web --list-hosts',output:'  hosts (1):\n    demo'},
  {command:'ansible -i course.yml web -m ansible.builtin.ping',output:`demo | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`}
 ],'~/ansible-ssh-course'),compact:true},
 'Подставь свой адрес. whoami должен вернуть student без запроса пароля сервера. --list-hosts читает список локально. -m выбирает модуль. Ответ pong подтверждает вход и запуск Python. Команда exit закроет Bash с агентом.',
 'Что проверить, если whoami работает, а ping не находит Python?',
 'Сравни результат command -v python3 на сервере с ansible_python_interpreter в course.yml.')

export const manualSSH=slide('Один запрос из Bash и Ansible',
 'Ответы green приведены в комментариях с #. Перед запуском подставь порт SSH для green из ./lab status.',
 walk('Терминал · AnsibleLab',`ssh -p 50002 -i .state/id_ed25519 \\
  -o IdentitiesOnly=yes \\
  -o StrictHostKeyChecking=yes \\
  -o UserKnownHostsFile=.state/known_hosts \\
  student@127.0.0.1 hostname
# green
source .venv/bin/activate
ansible -i .state/hosts.yml green \\
  -m ansible.builtin.command -a hostname
# green | CHANGED | rc=0 >>
# green`,[
  [1,1,'Клиент ssh берёт порт после -p и файл ключа после -i. Docker направит соединение на порт 22 контейнера green.'],
  [2,2,'Каждый -o задаёт настройку SSH. IdentitiesOnly ограничивает выбор ключами, указанными для этого подключения.'],
  [3,4,'Проверяем сервер по записям в .state/known_hosts. Если доверенной записи для адреса и порта нет, вход остановится.'],
  [5,6,'SSH входит как student и выполняет hostname в контейнере. В терминале увидишь одну строку green.'],
  [7,8,'Включаем окружение курса. Здесь -i выбирает inventory. Для green Ansible найдёт адрес, порт, пользователя и ключ в .state/hosts.yml.'],
  [9,11,'-m выбирает модуль command, -a передаёт ему команду hostname. Модуль по умолчанию отмечает запуск как CHANGED.']
 ]),
 'При запуске через ./lab ansible green -m command -a hostname тренажёр сам выбирает .state/hosts.yml. В корневом ansible.cfg остался inventory.yml для localhost. Явный параметр -i имеет приоритет.',
 'Какой флаг задаёт файл закрытого ключа в команде ssh?',
 'У ssh это -i. У ansible тот же флаг указывает список машин. Путь к ключу можно задать через --private-key.')
