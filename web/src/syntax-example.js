// One entry per page of the «В примере» group, in table order.
// File ranges are one-based and inclusive so they match the displayed sources.
export function exampleFragment(example,index){
 const {files={},run,commands,out,prepare}=example
 const first=Object.keys(files)[0]
 const lines=(text,start,end)=>text.split('\n').slice(start-1,end).join('\n')
 const part=(label,...blocks)=>({label,text:blocks.join('\n')})
 const file=(start=1,end,name=first)=>part(name,lines(files[name],start,end))
 const terminal=(...blocks)=>part('Терминал',...blocks)
 const output=part('Фрагмент вывода',out)
 const pair=(a,b)=>part(a.label,a.text,'','# '+b.label,b.text)
 const launch=(start,end)=>pair(file(start,end),terminal(run))
 const result=(start,end)=>pair(file(start,end),output)
 const pages={
  start:()=>[launch(1,3),file(1,6),result(4,6)],
  install:()=>[
   terminal(commands),
   pair(terminal(run),output),
   part('Данные пакета',out,'Version: 2.22.1','Location: …/.venv/lib/python3.14/site-packages',
    '','# requirements.txt','ansible-core==2.22.1')
  ],
  project:()=>[terminal(commands),pair(terminal(run),output)],
  yaml:()=>[file(1,4),file(3,8),launch(5,8)],
  config:()=>[file(),part('ansible.cfg и терминал',file(4,6).text,'','# Терминал',run,out)],
  inventory:()=>[launch(1,3),file(1,4),file(4,9),result(6,9)],
  adhoc:()=>[
   terminal(commands),
   terminal(run.split(' -a ')[0],'# Ответ без параметров','pong','',run,'# Ответ с параметрами',out)
  ],
  '01':()=>[launch(1,4),file(1,5),file(5,10),result(7,10)],
  '02':()=>[launch(1,4),file(3,8),file(5,8),pair(file(6,8),terminal(lines(run,2),out))],
  check:()=>[launch(1,4),file(),file(3,6)],
  '03':()=>[file(1,4),file(5,12),launch(10,12)],
  '04':()=>[pair(file(1,4),terminal(lines(run,1,1))),file(5,9),
   pair(file(7,9),file(1,2,'initial.env')),pair(file(7,9),terminal(lines(run,3),out))],
  '05':()=>[file(1,6),file(4,10),file(7,11),result(8,11)],
  '06':()=>[file(1,5),file(4,9),pair(file(7,9),file(1,3,'templates/list.j2')),file(1,6,'templates/list.j2')],
  '07':()=>[file(1,6),file(3,9),result(7,11)],
  '08':()=>[file(1,7),file(4,9),result(8,11)],
  '09':()=>{
   const role=(name,start,end)=>file(start,end,'roles/retention/'+name)
   return [file(),pair(role('defaults/main.yml'),role('tasks/main.yml',1,3)),
    pair(role('tasks/main.yml',2,5),role('templates/policy.j2'))]
  },
  galaxy:()=>[file(),terminal('ansible-galaxy collection install \\', '  -r requirements.yml -p ./collections',run),
   terminal(run,out,'','ansible-doc -s community.general.ini_file')],
  keys:()=>[terminal(commands),pair(terminal(run),output),
   terminal(run,out,'','# Пример создания пары ключей','ssh-keygen -t ed25519 -f ~/.ssh/ansible_class','ssh-keygen -lf ~/.ssh/ansible_class.pub')],
  ssh:()=>[terminal(commands),pair(terminal(run),output),
   terminal(run,out,'','# Та же настройка в inventory','ansible_port: 2222')],
  '10':()=>[terminal(commands),file(1,5),file(3,8),result(6,8)],
  '11':()=>[
   part('Запуск для группы web',run,'','# example.yml',file(1,1).text,'','# group_vars/web.yml',files['group_vars/web.yml']),
   pair(file(1,4),file(1,1,'host_vars/blue.yml')),result(3,7)
  ],
  priority:()=>[launch(1,4),pair(terminal(run),output),result(5,7)],
  '12':()=>[launch(1,4),file(3,7),file(7,11),part('Пример прав каталога',file(8,11).text,'','# Возможный результат',out+' Права 0755')],
  vault:()=>[pair(terminal(run),output),
   part('Команда и начало YAML','ansible-vault encrypt_string --prompt --name demo_token','','demo_token: !vault |','  $ANSIBLE_VAULT;1.1;AES256','  …')],
  secrets:()=>[terminal(commands),pair(terminal(run),output),
   part('vault.yml и проверка в терминале',file(3,7).text,'','# Результат команды assert',out)],
  '13':()=>[pair(terminal(prepare),file(1,1,'status.txt')),file(3,8),file(7,12),result(9,13)],
  '14':()=>[file(1,5),file(4,8),file(5,10),result(9,12)],
  environments:()=>[launch(1,4),file(3,8),file(5,8)],
  '15':()=>[
   part('Запуск и выбор роли',run,'','# example.yml',file(1,2).text,'  …',file(6,7).text),
   pair(file(6,7),file(1,4,'roles/report/tasks/main.yml')),
   file(1,6,'roles/report/tasks/main.yml')
  ],
  home:()=>[terminal(run,out,'','./lab hint 1'),terminal('./lab plan 1','./lab run 1','./lab check 1')]
 }
 return pages[example.id]()[index]
}
