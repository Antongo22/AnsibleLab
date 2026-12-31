// Distinguish the Bash operation from the Ansible feature with the same purpose.
// The output panes are illustrations, never live shell or server responses.
export const reviews={
 '01':{
  pairs:[['node=localhost','Имя узла из inventory_hostname'],['printf','Модуль debug'],['%s и "$node"','Подстановка {{ inventory_hostname }}'],['Текст в кавычках','Параметр msg']],
  output:[['Сообщение в журнале','Привет, localhost!'],['PLAY RECAP','localhost : ok=1 changed=0 unreachable=0 failed=0 skipped=0 rescued=0 ignored=0']],
  note:'Счётчик ok включает успешно выполненные задачи. В changed входят те из них, которые что-то изменили. Печать сообщения проходит успешно и оставляет файлы как были.'
 },
 '02':{
  pairs:[['mktemp -d','Тренажёр готовит lab_dir'],['> "$file"','Путь dest у copy'],['printf и \\n','Текст content с переводом строки'],['chmod 600','mode: "0600"']],
  output:[['sandbox/work/02/hello.txt','hello ansible'],['Права файла','-rw-------   hello.txt']],
  note:'У владельца есть чтение и запись. Последние шесть дефисов показывают, что у группы и остальных прав нет. После слова ansible в файле остаётся перевод строки.'
 },
 '03':{
  pairs:[['release=v1','release: v1 в vars'],['"$app_port"','{{ app_port }}'],['mkdir -p','file с state: directory'],['chmod 755','mode: "0755"'],['cat > "$file" <<EOF','copy с блоком content: |']],
  output:[['Папка после первого запуска','sandbox/work/03/\n└── app/                 0755\n    └── config.env       0644'],['app/config.env','VERSION=v1\nPORT=8080'],['После смены версии и порта','VERSION=v2\nPORT=9000']],
  note:'В файле две строки с переводом строки в конце. Чтобы программа получила значения VERSION и PORT, она должна прочитать этот файл.'
 },
 '04':{
  pairs:[['^PORT=','Начало строки в regexp'],['sed "s/…/…/"','lineinfile с параметром line'],['diff -u','[diff] и always в ansible.cfg'],['mv при различии','Запись изменённого файла модулем']],
  output:[['Вывод diff -u из примера на Bash','--- service.env\n+++ new.env\n@@ -1,3 +1,3 @@\n NAME=tasks\n-PORT=3000\n+PORT=8080\n LOG=info'],['sandbox/work/04/service.env','NAME=tasks\nPORT=8080\nLOG=info']],
  note:'Минус отмечает старую строку, плюс обозначает новую. В самом файле этих знаков нет. Отдельная кнопка «Опыт с ansible.cfg» демонстрирует разницу на временной строке LOG.'
 },
 '05':{
  pairs:[['Массив services','Список словарей в vars'],['for row in …','Цикл loop'],['read -r name port enabled','Поля item.name, item.port и item.enabled'],['Условие и continue','Фильтр выполнения when'],['"$name.port"','Имя файла из item.name']],
  output:[['Файлы в чистой папке','sandbox/work/05/\n├── api.port\n└── web.port'],['Содержимое каждого файла','api.port    8000\nweb.port    8080']],
  note:'У mail поле enabled равно false. Задача пропускает этот элемент. Если файл mail.port уже существовал, пропуск задачи сам по себе его не удалит.'
 },
 '06':{
  pairs:[['"$release"','{{ release }} в шаблоне'],['for … done','{% for … %} и {% endfor %}'],['if … fi','{% if … %} и {% endif %}'],['{ … } > файл','Модуль template с параметром dest']],
  output:[['service.conf при debug_mode=false','version=v1\nserver=blue:8080\nserver=green:8080'],['Один сервер canary и debug_mode=true','version=v7\nserver=canary:8080\ndebug=on']],
  note:'В файле виден готовый текст. Строки с командами Jinja управляют созданием этого текста и в результат не попадают.'
 },
 '07':{
  pairs:[['$(uname -s)','command и register: kernel'],['$?','Поле kernel.rc'],['"$kernel"','Поле kernel.stdout'],['Проверка [[ … ]]','Условия that модуля assert']],
  output:[['Пример для Linux и WSL','kernel.rc       0\nkernel.stdout   Linux\nsystem          Linux'],['kernel.txt в Linux и WSL','Linux'],['kernel.txt на Mac','Darwin']],
  note:'Значение зависит от целевой машины. При локальном запуске на Mac команда uname -s и факт system оба дают Darwin. Проверка сравнивает два источника и не требует слова Linux.'
 },
 '08':{
  pairs:[['cmp -s','Модуль copy сравнивает данные'],['pending=true','Уведомление notify при changed'],['activate()','Именованный обработчик в handlers'],['cp на том же узле','copy с remote_src: true']],
  output:[['После первого запуска','desired.txt    v1\nactive.txt     v1'],['После передачи release=v2','desired.txt    v2\nactive.txt     v2']],
  note:'Сначала меняется desired.txt. Задача ставит обработчик в очередь. Когда он выполняется, версия из подготовленного файла попадает в active.txt.'
 },
 '09':{
  pairs:[['${title-DevOps}','Значение из defaults/main.yml'],['banner()','Задачи роли в tasks/main.yml'],['Вызов banner "$host"','Подключение роли через roles'],['printf с двумя %s','Шаблон templates/banner.j2']],
  output:[['sandbox/work/09/banner.txt','DevOps @ localhost'],['С параметром -e title=Release','Release @ localhost']],
  note:'Роль читает стандартный заголовок из defaults. Параметр запуска меняет заголовок для этого вызова. Имя узла в обеих строках приходит из инвентаря.'
 },
 '10':{
  pairs:[['for и ssh','Цели из hosts: web'],['python3 --version','Часть проверки, которую делает ping'],['machine=$(hostname)','command с register: machine'],['"$node" и "$machine"','inventory_hostname и machine.stdout']],
  output:[['На blue в /home/student/node.txt','blue=blue'],['На green в /home/student/node.txt','green=green']],
  note:'Левая часть приходит из инвентаря, правая из Linux. Пути совпадают, но каждый контейнер хранит собственный файл.'
 },
 '11':{
  pairs:[['region=classroom','Общее значение в group_vars/web.yml'],['weight=10','Вес всей группы web'],['Условие для green','Исключение в host_vars/green.yml'],['printf на узле','Запись итоговых значений через copy']],
  output:[['region.env на blue','REGION=classroom\nWEIGHT=10'],['region.env на green','REGION=classroom\nWEIGHT=30']],
  note:'До вызова copy Ansible выбирает значения для конкретного узла. Переопределение weight на green сохраняет полученное от группы значение region.'
 },
 '12':{
  pairs:[['sudo','become: true у отдельной задачи'],['chown root:student','Параметры owner и group'],['chmod 0750','Режим каталога в file'],['chmod 0640','Режим файла в copy'],['cat без sudo','Проверка чтения от student']],
  output:[['Права и владельцы на обоих узлах','drwxr-x---  root student  /opt/ith-lab\n-rw-r-----  root student  policy.txt'],['cat от student на blue','read only'],['cat от student на green','read only']],
  note:'Для группы student буква x у каталога разрешает пройти к файлу. Буква r у файла разрешает прочитать его. Для записи нужна w, которой у группы нет.'
 },
 '13':{
  pairs:[['curl и ключ -w','Модуль uri и поле status'],['Тело в ответе curl','return_content и reply.content'],['Сравнение с "$want"','Условие until'],['До шести вызовов','Первый запрос и retries: 5'],['sleep 1','Пауза delay: 1']],
  output:[['GET /status на blue','HTTP 200\nblue v1'],['GET /status на green','HTTP 200\ngreen v1']],
  note:'Оба запроса идут на 127.0.0.1:8080 внутри соответствующего контейнера. Один и тот же адрес обращается к двум разным экземплярам Nginx.'
 },
 '14':{
  pairs:[['Сравнение со stable','Условие assert в block'],['Ветка else','Обработка отказа через rescue'],['verdict=…','Присваивание через set_fact'],['Запись после fi','Сохранение решения в always']],
  output:[['verdict.txt при candidate=bad','blue   → rejected\ngreen  → rejected'],['verdict.txt при candidate=stable','blue   → accepted\ngreen  → accepted']],
  note:'Файл показывает, приняли ли версию. Строка rescued=1 в отчёте Ansible показывает, что обработка ошибки прошла успешно.'
 },
 '15':{
  pairs:[['Цикл по одному узлу','Размер партии serial: 1'],['tee записывает HTML','template публикует index.html'],['curl запрашивает /','uri проверяет главную страницу'],['Сравнение HTML','Условие until'],['exit 1 останавливает цикл','any_errors_fatal при ошибке']],
  output:[['GET / на blue после обновления','<h1>blue / v2</h1>'],['GET / на green после обновления','<h1>green / v2</h1>']],
  note:'Каждый ответ должен содержать и имя текущего узла, и версию v2. Для проверки главной страницы роль читает HTML по пути /. Отдельный адрес /status возвращает короткую строку состояния.'
 }
}

// Captured with the Bash examples below their respective lessons, including
// stderr in 14. The temporary filename and the user in ls -l are illustrative.
const bashText={
 '01':'Привет, localhost!',
 '02':'hello ansible\n-rw-------  1 student  staff  14 Dec 16 11:30 /tmp/tmp.7mSQaP/hello.txt',
 '03':'     1\tVERSION=v1\n     2\tPORT=8080',
 '04':reviews['04'].output.map(([,text])=>text).join('\n'),
 '05':'api.port 8000\nweb.port 8080',
 '06':reviews['06'].output[0][1],
 '07':'Ядро Darwin',
 '08':'v1\nv1',
 '09':'DevOps @ localhost',
 '10':'Python 3.13.18\nblue=blue\nPython 3.13.18\ngreen=green',
 '11':'blue\nREGION=classroom\nWEIGHT=10\ngreen\nREGION=classroom\nWEIGHT=30',
 '12':'read only',
 '13':'blue v1\n:200',
 '14':'Версия отклонена\nrejected',
 '15':'<h1>blue / v2</h1>\n<h1>green / v2</h1>'
}

export function bashLogs(id,command){
 const output=bashText[id]
 if(id==='12')return ['blue','green'].map(host=>({command:'# '+host+'\n'+command,output}))
 if(id==='14')return [{command,output},{command:'set -- stable\n'+command,output:'accepted'}]
 return [{command,output}]
}
