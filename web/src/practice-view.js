import './practice.css'
import {Eye,EyeOff,FileCode2,X} from 'lucide'
import {openOutput} from './output-view.js'
import {practiceLogs} from './practice-logs.js'

// The lecture reuses the full course examples without changing the route or
// touching the editor. Each result describes the input currently on screen.
export function setupPractice({root,full,icon,esc,formatCode}){
 const topics=new Map(full.filter(p=>p.visual.type==='practice').map(p=>[p.id,p]))
 const notice=full.find(p=>p.id==='02'&&p.key===4).visual.text
 const repeat={
  id:'repeat',
  title:'Что изменится при повторе?',
  lead:'Плейбук записывает две строки в notice.txt с правами 0644. Сравни три исходных состояния файла.',
  notes:'Модуль copy сравнивает содержимое и права. Одинаковый итог можно получить с записью или без неё. Счётчик changed показывает число задач, которым понадобилось изменение.',
  visual:{cases:[
   ['Файла нет','Файл появится с двумя строками и правами 0644.'],
   ['Уже совпадает','Совпадают текст и права. Повторный запуск ничего не меняет.'],
   ['Права 0600','Текст совпал. Права меняются на 0644, поэтому задача отмечена как changed.']
  ].map(([label,why],i)=>({label,name:'notice.yml',code:notice,mark:i===2?[10]:[6,7,8,9],
   command:'ansible-playbook notice.yml',out:'service=api\nrelease=v1',why:why+' В отчёте changed='+(i===1?0:1)+'.'}))}
 }
 function forSlide(page){
  if(page.id==='01'&&[3,4].includes(page.key))return topics.get('yaml')
  if(page.id==='02'&&[1,4].includes(page.key))return repeat
  return topics.get(page.id)
 }

 const dialog=document.createElement('dialog')
 dialog.id='practiceDialog'
 dialog.setAttribute('aria-labelledby','practiceHeading')
 root.append(dialog)
 function mount(parent,id,cases){
  const copy=parent.querySelector('.d-copy')
  const visual=parent.querySelector('.d-visual')
  const resultId=parent.id+'Result'
  visual.innerHTML=`<div class="v-choices case-choices" role="group" aria-label="Варианты примера">
    ${cases.map(({label},i)=>`<button data-case="${i}">${esc(label)}</button>`).join('')}</div>
    <div class="d-code case-code"><div class="d-caption">${icon(FileCode2,18)}<span></span></div>
     <pre aria-live="polite"></pre><div class="case-command" hidden></div></div>`
  copy.insertAdjacentHTML('beforeend',`<div class="case-result">
    <button class="case-log" hidden>Полный вывод</button>
    <button class="case-reveal" aria-controls="${resultId}" title="Показать или скрыть результат (R)"></button>
    <div id="${resultId}" aria-live="polite" hidden><pre></pre><div></div></div>
   </div>`)
  const buttons=Array.from(visual.querySelectorAll('[data-case]'))
  const reveal=copy.querySelector('.case-reveal')
  const log=copy.querySelector('.case-log')
  const result=reveal.nextElementSibling
  let index=0
  log.onclick=()=>openOutput(practiceLogs(id,index),cases[index].label)
  function show(visible){
   const item=cases[index]
   log.hidden=!visible||!practiceLogs(id,index)
   result.hidden=!visible
   reveal.setAttribute('aria-expanded',visible)
   reveal.innerHTML=icon(visible?EyeOff:Eye,17)+(visible?'Скрыть результат':'Показать результат')
   result.querySelector('pre').textContent=visible?item.out:''
   result.querySelector('div').textContent=visible?item.why:''
  }
  function select(i){
   index=i
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
   const {code,name,mark=[],command}=cases[i]
   const run=visual.querySelector('.case-command')
   run.hidden=!command
   run.textContent=command||''
   visual.querySelector('.d-caption span').textContent=name
   visual.querySelector('pre').innerHTML=code.split('\n').map((line,j)=>
    `<span class="case-line${mark.includes(j+1)?' marked':''}" data-number="${j+1}">${formatCode(line)}</span>`).join('')
   show(false)
  }
  buttons.forEach((btn,i)=>btn.onclick=()=>select(i))
  reveal.onclick=()=>show(result.hidden)
  select(0)
  return e=>{
   if(e.code==='KeyR')reveal.click()
   else if(['ArrowUp','ArrowDown'].includes(e.key)||parent===dialog&&['ArrowLeft','ArrowRight'].includes(e.key)){
    const next=index+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)
    if(cases[next])select(next)
   }else return false
   e.preventDefault()
   return true
  }
 }
 let onCard,onDialog
 function attach(parent,page){
  onCard=page.visual.type==='practice'?mount(parent,page.id,page.visual.cases):null
 }
 function open(page){
  const card=forSlide(page)
  if(!card)return
  dialog.innerHTML=`<div class="modalHead"><h2 id="practiceHeading">Пример по теме</h2>
   <button class="d-compact" aria-label="Закрыть пример">${icon(X)}</button></div>
   <div class="d-slide">
    <div class="d-copy"><h3>${esc(card.title)}</h3><p>${esc(card.lead)}</p></div>
    <div class="d-visual"></div>
   </div><p class="case-note">${esc(card.notes)}</p>`
  dialog.querySelector('.modalHead button').onclick=()=>dialog.close()
  onDialog=mount(dialog,card.id,card.visual.cases)
  dialog.showModal()
  dialog.scrollTop=0
 }
 function key(e){
  if(!dialog.open)return !!onCard?.(e)
  if(e.key==='Escape'||e.code==='KeyD'){
   e.preventDefault()
   dialog.close()
  }else onDialog(e)
  return true
 }
 return {attach,open,key,close:()=>dialog.open&&dialog.close()}
}
