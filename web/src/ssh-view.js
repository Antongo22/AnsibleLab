import {Laptop,Server,ArrowLeft,ArrowRight} from 'lucide'
import './ssh.css'

// Illustrative ports, matching the public inventory on ssh/5. No access to .state.
const steps=['1. Адрес','2. Проверка сервера','3. Вход по ключу','4. Модуль']
const choices=(key,values,label)=>`<div class="v-choices" role="group" aria-label="${label}">
 ${values.map(value=>`<button data-${key}>${value}</button>`).join('')}
</div>`

export function sshPanel(){
 return `<div class="v-wide ssh-panel">
  <div class="ssh-controls">
   ${choices('ssh-step',steps,'Этап подключения')}
   ${choices('ssh-node',['blue','green'],'Учебный сервер')}
  </div>
  <div class="ssh-route" aria-live="polite"></div>
 </div>`
}

function route(node,port){
 return [
  {
   client:['Ansible читает inventory',`ansible_host: 127.0.0.1\nansible_port: ${port}`],
   transfer:`127.0.0.1:${port}`,
   server:['Docker направляет запрос',`${node}:22\nСлужба SSH (sshd)`],
   notes:`Команда ./lab up готовит ключи и порты. При ./lab run 10 параметр -i .state/hosts.yml заменяет inventory.yml из ansible.cfg. Из группы web берём ${node}. Ansible запускает клиент ssh с портом ${port}. Свои порты покажет ./lab status.`
  },
  {
   client:['SSH сверяет ключ сервера',`.state/known_hosts\n[127.0.0.1]:${port}`],
   transfer:'Ключ сервера',reverse:true,
   server:['Сервер подтверждает свою личность','/etc/ssh/ssh_host_ed25519_key.pub'],
   notes:`При ./lab up тренажёр считал открытый ключ ${node} напрямую через Docker. Теперь SSH сверяет ключ для адреса и порта с этой записью. Если ключ изменился, проверка остановит вход. Сначала выясни причину.`
  },
  {
   client:['Клиент подписывает запрос','.state/id_ed25519\nЗакрытый ключ'],
   transfer:'Подпись',
   server:['SSH проверяет подпись','/home/student/.ssh/authorized_keys\nОткрытый ключ пользователя'],
   notes:'В inventory задан ansible_user: student. При запуске контейнера открытый ключ из .state/id_ed25519.pub попал в authorized_keys этого пользователя. Сервер проверяет подпись. Закрытый ключ остаётся на ноутбуке.'
  },
  {
   client:['Ansible получает ответ',`${node} | SUCCESS => {\n    "changed": false,\n    "ping": "pong"\n}`],
   transfer:'Результат',reverse:true,
   server:['Python выполняет модуль','/usr/local/bin/python3\nansible.builtin.ping'],
   notes:`Для отдельной проверки выполни ./lab ansible ${node} -m ping. Ansible передаёт модуль по SSH и запускает его через Python на ${node}. Ответ pong подтверждает оба шага. Устанавливать Ansible в контейнер не нужно.`
  }
 ]
}

export function mountSSH(area,{icon,formatCode}){
 const buttons=key=>Array.from(area.querySelectorAll('[data-ssh-'+key+']'))
 const nodes=buttons('node'),stages=buttons('step')
 const highlight=(list,i)=>list.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 const panel=(symbol,machine,[action,details])=>`<div class="d-code">
  <div class="d-caption">${icon(symbol,20)}${machine}</div>
  <strong>${action}</strong><pre>${formatCode(details)}</pre>
 </div>`
 let step=0,host=0
 function paint(){
  const name=nodes[host].textContent
  const item=route(name,50001+host)[step]
  highlight(nodes,host)
  highlight(stages,step)
  area.querySelector('.ssh-route').innerHTML=panel(Laptop,'Контроллер',item.client)+
   `<div class="ssh-direction">${item.transfer}${icon(item.reverse?ArrowLeft:ArrowRight,30)}</div>`+
   panel(Server,'Контейнер '+name,item.server)
  area.querySelector('#docNotes p').textContent=item.notes
 }
 stages.forEach((b,i)=>b.onclick=()=>{step=i;paint()})
 nodes.forEach((b,i)=>b.onclick=()=>{host=i;paint()})
 paint()
 return delta=>{step=Math.max(0,Math.min(steps.length-1,step+delta));paint();return true}
}
