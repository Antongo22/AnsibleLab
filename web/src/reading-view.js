import {ArrowLeft,ArrowRight,FileCode2,SquareTerminal,X} from 'lucide'
import {course} from './course.js'
import {localReading} from './reading-local.js'
import {middleReading} from './reading-middle.js'
import {deployReading} from './reading-deploy.js'
import {readLines,recall} from './reading.js'
import {reviews,bashLogs} from './reading-review.js'
import {openOutput} from './output-view.js'
import './reading.css'

const units={...localReading,...middleReading,...deployReading}
const num=n=>String(n).padStart(2,'0')

export function setupReading({root,icon,esc,formatCode,loadSolution}){
 const dialog=document.createElement('dialog')
 dialog.id='lineDialog'
 dialog.setAttribute('aria-label','Построчный разбор с примерами на Bash')
 root.append(dialog)
 dialog.innerHTML=`<div class="lr-head">
   <select id="lrLesson" aria-label="Урок для разбора">${course.map(([name],i)=>`<option value="${num(i+1)}">Урок ${num(i+1)}. ${esc(name)}</option>`).join('')}</select>
   <div class="lr-tabs" hidden><button id="lrCode">По строкам</button><button id="lrScript">Bash</button><button id="lrResults">Результат</button></div>
   <button id="lrClose" class="d-compact" aria-label="Закрыть разбор" title="К слайду (Esc)">${icon(X,21)}</button>
  </div>
  <div class="lr-body"></div>
  <div class="lr-foot" hidden>
   <span id="lrKeys">Выбери строку или листай стрелками</span>
   <button id="lrPrev">${icon(ArrowLeft)} Назад</button>
   <span id="lrCount"></span>
   <button id="lrNext" class="primary"><span></span> ${icon(ArrowRight)}</button>
  </div>`
 const find=selector=>dialog.querySelector(selector)
 const lesson=find('#lrLesson'),body=find('.lr-body'),foot=find('.lr-foot'),tabs=find('.lr-tabs')
 const prev=find('#lrPrev'),next=find('#lrNext'),code=find('#lrCode'),script=find('#lrScript'),results=find('#lrResults')
 const terminal=(title,script,showLog=false)=>`<div class="lr-terminal">
   <div>${icon(SquareTerminal,18)}${esc(title)}${showLog?'<button id="lrLog" class="log-expand">Полный вывод</button>':''}</div><pre>${esc(script)}</pre></div>`
 let steps=[],index=0,mode=code
 function close(){
  if(!dialog.open)return
  dialog.close()
  steps=[]
  body.replaceChildren()
 }
 function intro(){
  steps=[]
  index=0
  mode=code
  tabs.hidden=foot.hidden=true
  const id=lesson.value,unit=units[id]
  const [title,shell,text,question]=recall[id]
  body.innerHTML=`<div class="lr-intro">
    <section><div class="lr-label">Вспомним Bash</div>
     <h2>${esc(title)}</h2>${terminal('Bash',shell)}<p>${esc(text)}</p>
    </section>
    <section><div class="lr-label">Задача Ansible</div>
     <p>${esc(unit.goal)}</p><h3>${esc(question)}</h3>
     <button class="primary" id="lrReveal">Показать решение ${icon(ArrowRight)}</button>
     <p class="lr-hint" role="status">Откроется код с разбором каждой строки. Твои файлы и прогресс сохранятся.</p>
    </section>
   </div>`
  body.scrollTop=0
  const reveal=find('#lrReveal')
  reveal.onclick=async()=>{
   reveal.disabled=true
   find('.lr-hint').textContent='Загружаем пример…'
   try{
    const files=await loadSolution(id)
    // The student may have closed the dialog or changed lessons during the request.
    if(!dialog.open||!dialog.contains(reveal))return
    steps=readLines(unit,files)
    tabs.hidden=foot.hidden=false
    showCode()
    code.focus({preventScroll:true})
   }catch(error){
    if(!dialog.contains(reveal))return
    reveal.disabled=false
    find('.lr-hint').textContent='Не удалось открыть пример. '+error.message
   }
  }
 }
 function updateBar(){
  for(const tab of [code,script,results])tab.setAttribute('aria-pressed',tab===mode)
  prev.disabled=mode===code&&index===0
  const last=index===steps.length-1
  next.querySelector('span').textContent=mode===results?'К слайду':mode===script?'К итогам':last?'К Bash':'Дальше'
  find('#lrCount').textContent=mode===results?'Итог':mode===script?'Bash':'Шаг '+(index+1)+' / '+steps.length
  find('#lrKeys').textContent=mode===results?'Ожидаемые результаты для учебного стенда':
   mode===script?'Команды для сравнения. Просмотр их не запускает.':'Выбери строку или листай стрелками'
 }
 function scrollToLine(){
  const active=find('.lr-lines [aria-current]')
  if(!active)return
  const source=active.parentNode
  const y=active.offsetTop-source.scrollTop
  const margin=Math.min(2*active.offsetHeight,source.clientHeight/4)
  if(y<margin||y+active.offsetHeight>source.clientHeight-margin){
   source.scrollTop=active.offsetTop-(source.clientHeight-active.offsetHeight)/2
  }
 }
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(scrollToLine).observe(dialog)
 function select(i){
  if(!steps[i])return
  const step=steps[i],{file,no,line,info:[title,meaning,bash,why]}=step
  const source=find('.lr-lines')
  if(steps[index].file!==file||!source.childElementCount){
   const picker=find('#lrFile')
   picker.value=file
   find('.lr-filebar span').textContent=picker.length>1?(picker.selectedIndex+1)+' / '+picker.length:''
   source.innerHTML=steps.map((s,j)=>{
    if(s.file!==file)return ''
    const gap=s.no>1&&steps[j-1]?.no!==s.no-1?' class="lr-gap"':''
    return `<button data-line="${j}" tabindex="-1"${gap}><span>${s.no}</span><code>${formatCode(s.line)}</code></button>`
   }).join('')
  }
  const old=source.querySelector('[aria-current]')
  if(old){old.removeAttribute('aria-current');old.tabIndex=-1}
  index=i
  const active=find('[data-line="'+i+'"]')
  active.tabIndex=0
  active.setAttribute('aria-current','step')
  scrollToLine()
  const info=find('.lr-info')
  const spaces=line.length-line.trimStart().length
  const indent=spaces===0?'Без отступа':'Отступ в '+spaces+' '+(spaces===2||spaces===4?'пробела':'пробелов')
  info.innerHTML=`<div class="lr-label">Строка ${no} <span>${indent}</span></div>
    <h2>${esc(title)}</h2><p>${esc(meaning)}</p>${terminal('Сравни с Bash',bash)}<p class="lr-why">${esc(why)}</p>`
  info.scrollTop=body.scrollTop=0
  updateBar()
 }
 function showCode(){
  mode=code
  const names=Object.keys(units[lesson.value].files)
  body.innerHTML=`<div class="lr-layout">
    <div class="lr-editor">
     <div class="lr-filebar">${icon(FileCode2,18)}
      <select id="lrFile" aria-label="Файл решения" ${names.length===1?'disabled':''}>${names.map(file=>`<option>${esc(file)}</option>`).join('')}</select>
      <span></span>
     </div>
     <div class="lr-lines" role="group" aria-label="Строки файла"></div>
    </div>
    <section class="lr-info" aria-live="polite" aria-atomic="true"></section>
   </div>`
  const picker=find('#lrFile')
  picker.onchange=()=>{
   select(steps.findIndex(s=>s.file===picker.value))
   code.focus({preventScroll:true})
  }
  find('.lr-lines').onclick=e=>{
   const target=e.target.closest('[data-line]')
   if(target)select(+target.dataset.line)
  }
  select(index)
 }
 function showScript(){
  mode=script
  const {bash,compare}=units[lesson.value]
  body.innerHTML=`<div class="lr-layout lr-outcome lr-script">
    <section>${terminal('Пример на Bash',bash,true)}<p class="lr-why">${esc(compare)}</p></section>
    <section><h2>Как это записать в Ansible</h2>
     <table><thead><tr><th>Bash</th><th>Ansible</th></tr></thead>
      <tbody>${reviews[lesson.value].pairs.map(([sh,yml])=>`<tr><td>${esc(sh)}</td><td>${esc(yml)}</td></tr>`).join('')}</tbody></table>
    </section>
   </div>`
  find('#lrLog').onclick=()=>openOutput(bashLogs(lesson.value,bash),'Bash · урок '+lesson.value)
  body.scrollTop=0
  updateBar()
 }
 function showResults(){
  mode=results
  const unit=units[lesson.value]
  const {output,note}=reviews[lesson.value]
  body.innerHTML=`<div class="lr-layout lr-outcome lr-result">
    <section>${output.map(([title,text])=>terminal(title,text)).join('')}<p class="lr-why">${esc(note)}</p></section>
    <section><h2>Что произойдёт при запуске</h2>
     <dl>${unit.runs.map(([label,explanation])=>`<div><dt>${esc(label)}</dt><dd>${esc(explanation)}</dd></div>`).join('')}</dl>
     <p class="lr-answer">${esc(recall[lesson.value][4])}</p>
    </section>
   </div>`
  body.scrollTop=0
  updateBar()
 }
 function move(delta){
  if(mode===results)return delta<0?showScript():close()
  if(mode===script)return delta<0?showCode():showResults()
  if(index+delta===steps.length)return showScript()
  select(index+delta)
 }
 function open(id){
  lesson.value=id
  intro()
  dialog.showModal()
  find('#lrReveal').focus({preventScroll:true})
 }
 function key(e){
  if(!dialog.open)return false
  if(e.key==='Escape'||e.code==='KeyB')close()
  else if(!steps.length||e.target.tagName==='SELECT')return true
  else if(['ArrowRight','ArrowDown','PageDown'].includes(e.key))move(1)
  else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))move(-1)
  else if(e.key==='End')showResults()
  else if(e.key==='Home'){index=0;showCode()}
  else return true
  e.preventDefault()
  e.stopImmediatePropagation()
  if(dialog.open){
   if(e.target.hasAttribute?.('data-line')&&mode===code)find('[aria-current]').focus({preventScroll:true})
   else if(e.target.hasAttribute?.('data-line')||tabs.contains(e.target))mode.focus({preventScroll:true})
  }
  return true
 }
 lesson.onchange=intro
 find('#lrClose').onclick=close
 dialog.oncancel=e=>{e.preventDefault();close()}
 code.onclick=()=>{if(mode!==code)showCode()}
 script.onclick=showScript
 results.onclick=showResults
 prev.onclick=()=>move(-1)
 next.onclick=()=>move(1)
 return {open,close,key}
}
