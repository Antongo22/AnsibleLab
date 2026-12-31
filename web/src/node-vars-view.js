import {ArrowRight,FileText,Server,Terminal} from 'lucide'
import {nodeBash,nodeCases,nodeText,webVars} from './node-vars.js'
import './node-vars.css'

export function nodePanel(){
 return `<div class="v-wide node-vars">
  <div class="v-choices" role="group" aria-label="Сравнить источники переменных">
   ${nodeCases.map(({label},i)=>`<button type="button" data-vars="${i}">${label}</button>`).join('')}
  </div>
  <div class="node-diagram" aria-live="polite"></div>
 </div>`
}

export function mountNodeVars(area,{icon,formatCode}){
 const buttons=Array.from(area.querySelectorAll('[data-vars]'))
 const body=area.querySelector('.node-diagram')
 const file=(symbol,title,source)=>`<div class="d-code"><div class="d-caption">${icon(symbol,17)}${title}</div><pre>${source}</pre></div>`
 const arrow=`<span class="node-direction" aria-hidden="true">${icon(ArrowRight,26)}</span>`
 const hosts=['blue','green']
 let index
 function show(i){
  index=i
  const item=nodeCases[i]
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  area.querySelector('#docNotes p').textContent=item.notes
  const outputs=hosts.map(name=>nodeText(item,name))
  body.classList.toggle('node-bash',!!item.bash)
  if(item.bash){
   const log=hosts.map((name,j)=>name+'\n'+outputs[j]).join('\n')
   body.innerHTML=file(Terminal,'Bash на этом компьютере',formatCode(nodeBash))+arrow+
    file(Terminal,'Вывод в терминале',log)
   return
  }
  const sources=file(FileText,'group_vars/web.yml',formatCode(`region: ${webVars.region}\nweight: ${webVars.weight}`))+
   file(FileText,'host_vars/green.yml',formatCode(item.host.weight===undefined?'{}':'weight: '+item.host.weight))
  const template=file(FileText,'Текст для copy',formatCode('REGION={{ region }}\nWEIGHT={{ weight }}'))
  const files=hosts.map((name,j)=>{
   const lines=outputs[j].split('\n').map((line,k)=>{
    const key=k?'weight':'region'
    const override=item.extra?.[key]!==undefined||(name==='green'&&item.host[key]!==undefined)
    return override?'<mark>'+line+'</mark>':line
   })
   return file(Server,name+' · region.env',lines.join('\n'))
  }).join('')
  body.innerHTML=`<div class="node-files">${sources}</div>${arrow}
   <div class="node-copy">${template}<code>/home/student/region.env</code></div>
   <div class="node-branches">${arrow}${arrow}</div><div class="node-files">${files}</div>`
 }
 buttons.forEach((b,i)=>b.onclick=()=>show(i))
 show(1)
 return delta=>{show(Math.max(0,Math.min(buttons.length-1,index+delta)));return true}
}
