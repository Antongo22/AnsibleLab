import {readFileSync} from 'node:fs'

// Browser tests never read .state or connect to a real server.
export function references(id,online=false){
 const result={}
 const add=(name,description)=>result[name]={description,text:readFileSync('../'+name,'utf8'),preview:false}
 if(+id<10)add('inventory.yml','Для localhost используется local.')
 else result['.state/hosts.yml']={
  preview:!online,description:online?'У каждого узла свой порт SSH.':'Нажми «Поднять стенд», чтобы увидеть порты SSH.',
  text:online?`web:
  hosts:
    blue:
      ansible_port: 51001
      http_port: 51002
    green:
      ansible_port: 51003
      http_port: 51004
  vars:
    ansible_host: 127.0.0.1
    ansible_user: student
`:`web:
  hosts:
    blue: {}
    green: {}
`
 }
 if(id==='04')add('tools/config_demo.yml','Опыт с ansible.cfg')
 else add('ansible.cfg','Настройки проекта')
 if(+id>=10)add('compose.yaml','Контейнеры blue и green')
 return result
}
