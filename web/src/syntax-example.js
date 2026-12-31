import {introOutputs} from './intro-outputs.js'

// Each page describes the complete sources to compare with the current table.
// One entry per table row: a 1-based line number, a list of lines, or 0
// when that row refers only to the companion file or terminal.
export function examplePages(example){
 const {files={},commands,prepare,run,out,id}=example
 const first=Object.keys(files)[0]
 const file=(lines,name=first)=>({label:name,text:files[name],lines})
 const terminal=(lines,text=run)=>({label:'Команда',text,lines})
 const output=(lines,text=out)=>({label:'Результат',text,lines})
 const shell=(lines,text=commands)=>({label:'Терминал',text,lines})
 const simple=(...parts)=>parts.map(lines=>[file(lines)])
 switch(id){
  case 'start':return [
   [file([0,0,1,0]),terminal([1,1,0,1])],
   ...simple([2,3,4,5],[5,6,6,6])
  ]
  case 'install':return [
   [shell([1,1,1,2])],
   [output([0,0,1]),shell([2,2,2])],
   [output([[1,2],8,0]),
    {label:'requirements.txt',text:'ansible-core==2.22.1',lines:[0,0,1]}]
  ]
  case 'project':return [
   [shell([2,[3,4],4])],
   [shell([4,4,4]),output([0,[2,3],[2,3]])]
  ]
  case 'yaml':return [
   ...simple([1,1,[2,3],2],[3,4,5,6]),
   [file([7,8,8,0]),terminal([0,0,0,1])]
  ]
  case 'config':return [
   [file([1,2,3,4])],
   [file([5,6,0,0]),shell([0,0,1,2],run+' | grep DEFAULT_FORKS\n# '+out.split('\n').find(s=>s.startsWith('DEFAULT_FORKS(')))]
  ]
  case 'inventory':return [
   [file([0,0,6,1]),terminal([1,1,1,0])],
   ...simple([2,3,4],[4,5,6,7]),
   [file([8,9,6]),output([0,0,[1,2,3]])]
  ]
  case 'adhoc':return [
   [shell([3,3,3,3])],
   [shell([6,6,[6,9],[1,4]],'ansible blue -m ansible.builtin.ping\n'+out.replace('"ready"','"pong"')+'\n'+run+'\n'+out)]
  ]
  case '01':return [
   [file([0,0,1,2]),terminal([1,1,0,0])],
   ...simple([3,3,4],[5,6,7,8],[9,10,10])
  ]
  case '02':return [
   [file([0,1,2,3]),terminal([1,0,0,0])],
   ...simple([4,5,6],[6,7,7]),
   [file([8,8,0]),terminal([0,0,2])]
  ]
  case 'check':return [
   [file([4,6,7,8]),terminal([1,0,0,0])],
   ...simple([8,8,9],[9,9,10])
  ]
  case '03':return [
   ...simple([1,2,3,4],[5,6,[7,8],9]),
   [file([10,[11,12],4,0]),terminal([0,0,1,2])]
  ]
  case '04':return [
   [file([0,1,2,4]),terminal([1,0,0,0])],
   [file([5,6,7])],
   [file([7,8,8,9]),file([0,0,0,1],'initial.env')],
   [file([9,[4,9],0]),terminal([0,0,3])]
  ]
  case '05':return simple(
   [1,2,4,[5,6]],
   [5,5,8],
   [10,11,[8,10,11],9],
   [9,9,9]
  )
  case '06':return [
   ...simple([1,2,4,4],[5,7,8]),
   [file([9,0,0,0]),file([0,1,2,3],'templates/list.j2')],
   [file([5,4,5]),file([4,5,6],'templates/list.j2')]
  ]
  case '07':return simple([1,2,3,4],[4,5,6,7],[8,9,10,11])
  case '08':return simple([1,2,3,4],[5,6,7,[4,7]],[8,9,10,11])
  case '09':{
   const tasks='roles/retention/tasks/main.yml'
   return [
    [file([1,2,3,4])],
    [file([1,0,1,2],tasks),file([1,1,0,0],'roles/retention/defaults/main.yml')],
    [file([3,4,5,0],tasks),file([0,0,0,1],'roles/retention/templates/policy.j2')]
   ]
  }
  case 'galaxy':return [
   [file([1,2,3])],
   [file([2,0,0]),shell([1,2,2],'ansible-galaxy collection install -r requirements.yml -p ./collections\n'+run)],
   [file([0,0,2]),shell([1,2,3],run+'\n# Найди параметр dest:\nansible-doc -s community.general.ini_file')]
  ]
  case 'keys':return [
   [shell([3,3,3,3])],
   [shell([3,3,3,3]),output([0,0,0,1])],
   [shell([3,5,6],commands+'\n\nssh-keygen -t ed25519 -f ~/.ssh/ansible_class\nssh-keygen -lf ~/.ssh/ansible_class.pub')]
  ]
  case 'ssh':return [
   [shell([3,3,3,3])],
   [shell([3,3,3]),output([1,0,0])],
   [shell([3,3,3]),{label:'Пример inventory.yml',text:`web:
  hosts:
    blue:
      ansible_host: 127.0.0.1
      ansible_user: student
      ansible_port: 2222`,lines:[0,0,6]}]
  ]
  case '10':return [
   [file([0,1,0,1]),terminal([1,1,1,1])],
   ...simple([1,2,3],[4,5,6],[7,8,8])
  ]
  case '11':return [
   [file([0,1,0,0]),file([0,0,1,2],'group_vars/web.yml'),terminal([1,0,0,0])],
   [file([0,0,2,3]),file([1,1,0,0],'host_vars/blue.yml')],
   [file([4,5,6,7])]
  ]
  case 'priority':return [
   [file([1,3,4,0]),terminal([0,0,0,1])],
   [file([0,4,4,4]),terminal([1,1,1,1])],
   [file([6,7,7,7])]
  ]
  case '12':return [
   [file([0,1,2,3]),terminal([1,0,0,0])],
   ...simple([4,5,6],[7,8,9,10]),
   [file([11,11,11]),{label:'Сообщения debug',lines:[0,[1,2],[1,2]],
    text:Array.from(out.matchAll(/ok: \[(\w+)\] => \{\s+"msg": "([^"]+)"/g),
     ([,host,msg])=>host+' · '+msg).join('\n')}]
  ]
  case 'vault':{
   const {command,output:log}=introOutputs['secrets/2'][0]
   const lines=log.split('\n')
   return [
   [shell([3,3,3,0]),{label:'Параметр из справки',text:out.split('\n').find(s=>s.includes('--prompt ')).trim(),lines:[0,0,0,1]}],
   [{label:'Готовый YAML',text:lines.slice(5).join('\n'),lines:[1,1,1]},
    shell([4,0,0],[command,...lines.slice(0,5)].join('\n'))]
   ]
  }
  case 'secrets':return [
   [file([1,7,0,8]),terminal([1,1,1,1])],
   [file([0,8,11,11]),terminal([1,1,1,1])],
   [file([9,10,0]),output([0,0,3])]
  ]
  case '13':return [
   [file([0,0,0,0],'status.txt'),terminal([1,1,1,1],prepare)],
   ...simple([4,5,6],[8,[9,10],9,10],[11,12,13])
  ]
  case '14':return simple([1,2,3,4],[5,6,7],[7,8,8,9],[10,11,12])
  case 'environments':return [
   [file([0,0,1,3]),terminal([1,1,0,0])],
   ...simple([5,6,6],[6,7,8])
  ]
  case '15':return [
   [file([0,1,2,6]),terminal([1,0,0,0])],
   [file([7,6,0,0]),file([0,1,[1,2],3],'roles/report/tasks/main.yml')],
   [file([4,4,[5,6]],'roles/report/tasks/main.yml')]
  ]
  case 'home':{
   const text=[run,'./lab hint 1','./lab plan 1','./lab run 1','./lab check 1'].join('\n')
   return [[shell([1,1,2],text)],[shell([3,4,5],text)]]
  }
 }
}
