import {parseLesson,readingSections} from './lesson.js'
import {mountRoleFlow} from './role-flow.js'
import {course} from './course.js'
import {ArrowLeft,ArrowRight,X} from 'lucide'

// The instructor can open the same explanations as a student without loading any work files.
export function setupCompanion({root,icon,esc,md}){
 const panel=document.createElement('dialog')
 panel.id='docCompanion'
 panel.setAttribute('aria-labelledby','partName')
 panel.innerHTML=`<div class="modalHead"><h2 id="partName"></h2>
  <button class="d-compact" aria-label="Закрыть теорию">${icon(X)}</button></div>
  <div class="part-nav"><button aria-label="Назад по теории">${icon(ArrowLeft)}</button>
   <select aria-label="Раздел теории"></select><button aria-label="Дальше по теории">${icon(ArrowRight)}</button></div>
  <div class="reading" tabindex="0"></div>`
 root.append(panel)
 const [close,prev,next]=panel.querySelectorAll('button')
 const list=panel.querySelector('select'),body=panel.querySelector('.reading')
 let parts=[],i=0
 function paint(pos){
  if(!parts[pos])return
  i=pos
  list.selectedIndex=i
  body.innerHTML=md.render(parts[i].body)
  mountRoleFlow(body)
  // Links to workspace files are handled in the lesson editor.
  for(const a of body.querySelectorAll('a'))a.replaceWith(a.textContent)
  body.scrollTop=0
  prev.disabled=i===0
  next.disabled=i===parts.length-1
 }
 list.onchange=()=>paint(list.selectedIndex)
 close.onclick=()=>panel.close()
 prev.onclick=()=>paint(i-1)
 next.onclick=()=>paint(i+1)
 function open(n){
  const id=String(n).padStart(2,'0')
  const lesson=parseLesson(require('../../lessons/'+id+'.md'))
  parts=readingSections(lesson)
  panel.querySelector('h2').textContent='Урок '+id+' · '+course[n-1][0]
  list.innerHTML=parts.map(({title},j)=>`<option>${j+1} / ${parts.length} · ${esc(title.replaceAll('`',''))}</option>`).join('')
  paint(0)
  panel.showModal()
  body.focus()
 }
 function key(e){
  if(!panel.open)return false
  if(e.key==='Escape'){e.preventDefault();panel.close()}
  if(e.target!==list&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   paint(i+(e.key==='ArrowRight'?1:-1))
  }
  return true
 }
 return {open,key,close:()=>panel.open&&panel.close()}
}
