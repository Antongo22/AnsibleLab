import {ArrowRight,Laptop,Server,Terminal} from 'lucide'
import {demoSources} from './demo-sources.js'
import {openOutput} from './output-view.js'
import {introInventory,kernel} from './targets.js'
import './target-view.css'

// Patterns refer to the public examples/intro inventory. Nothing is executed.
const patterns=[
 ['web',[3,6,8,9],'blue, green','При ansible_connection: local задача дважды запускается на одном ноутбуке без SSH.'],
 ['blue',[8],'blue','Это имя одного узла. green остаётся в группе, но не участвует в этом запуске.'],
 ['all',[1,8,9],'blue, green','Группа all охватывает все узлы из файла. Отдельной записи localhost здесь нет.'],
 ['ungrouped',[],'0 целей','Сюда входят узлы без других групп. Оба узла уже в web, поэтому группа пуста.'],
 ['localhost',[],'localhost','В файле нет localhost. При прямом обращении Ansible сам создаёт эту локальную цель.'],
 ['db',[],'0 целей','В списке нет группы или узла db. Ansible выдаст предупреждение и пропустит задачи.']
]

export function targetPanel(v,{icon,formatCode}){
 const names=v.mode==='names'
 const options=names?patterns.map(([name])=>name):['Локально','По SSH']
 const file=(label,content)=>`<div class="d-code"><div class="d-caption">${label}</div><pre>${content}</pre></div>`
 const lines=(code,mark)=>code.split('\n').map((line,i)=>`<span class="target-line${mark.includes(i+1)?' active':''}">${formatCode(line)}</span>`).join('\n')
 const body=names?
  file('examples/intro/inventory.yml',lines(introInventory,[]))+
  `<div class="target-selection">${file('hello.yml',lines(demoSources.inventory['hello.yml'].trimEnd(),[1]))}
   <div class="target-result" aria-live="polite">
    <strong></strong>${icon(ArrowRight,19)}<strong></strong>
    <div></div>
   </div></div>`:
  file('examples/kernel.yml',lines(kernel,[1,4,9,10]))+
  `<div class="target-route" aria-live="polite">
   <div class="target-command">${icon(Terminal,20)}<code></code></div>
   <div class="target-method"></div>
   <div class="target-map"></div>
   <button type="button" class="secondary target-output">Полный вывод</button>
  </div>`
 return `<div class="v-wide targets">
  <div class="v-choices" role="group" aria-label="${names?'Цели плейбука':'Способ подключения'}">
   <b>${names?'hosts:':'Inventory'}</b>
   ${options.map((label,i)=>`<button type="button" data-target="${i}">${label}</button>`).join('')}
  </div>
  <div class="target-columns">${body}</div>
 </div>`
}

export function mountTargets(area,v,{icon,formatCode}){
 const root=area.querySelector('.targets')
 const find=selector=>root.querySelector(selector)
 const buttons=[...root.querySelectorAll('[data-target]')]
 let index=0
 function select(i){
  index=i
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  if(v.mode==='names'){
   const [pattern,marked,hosts,why]=patterns[i]
   find('.target-selection .target-line').innerHTML=formatCode('- hosts: '+pattern)
   root.querySelectorAll('.target-columns > .d-code .target-line').forEach((el,j)=>{
    el.classList.toggle('active',marked.includes(j+1))
   })
   find('.target-result strong').textContent='hosts: '+pattern
   find('.target-result strong:last-of-type').textContent=hosts
   find('.target-result div').textContent=why
  }else{
   const remote=i===1
   find('.target-command code').textContent=v.runs[i].command
   find('.target-method').textContent=remote
    ?'По умолчанию Ansible использует SSH. Docker направит подключения к student@127.0.0.1 в разные контейнеры.'
    :'При ansible_connection: local обе команды выполняются на одном Mac. Его ядро называется Darwin.'
   const map=find('.target-map')
   map.classList.toggle('remote',remote)
   map.innerHTML=['blue','green'].map((node,n)=>`
    <b>${node}</b><span>${remote?'порт '+(50001+n):'local'} ${icon(ArrowRight,20)}</span>
    ${remote?`<div>${icon(Server,21)} ${node}:22</div>`:n===0?`<div>${icon(Laptop,24)} Один Mac</div>`:''}
    <strong>${node} ${remote?'Linux':'Darwin'}</strong>`).join('')
   find('.target-output').onclick=()=>openOutput([v.runs[i]],'examples/kernel.yml')
  }
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i))
 select(0)
 return delta=>{select(Math.min(buttons.length-1,Math.max(0,index+delta)));return true}
}
