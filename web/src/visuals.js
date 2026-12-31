import {sshPanel,mountSSH} from './ssh-view.js'
import {targetPanel,mountTargets} from './target-view.js'
import {nodePanel,mountNodeVars} from './node-vars-view.js'
import {diagram} from './diagrams.js'
import {openOutput} from './output-view.js'
import {Copy,ChevronLeft,ChevronRight,RotateCcw,Check,ArrowRight} from 'lucide'

// All examples are local to the slide. Only the editor calls the lab runner.
export function setupVisuals({icon,esc,formatCode,progress}){
 const $=id=>document.getElementById(id)
 let move=()=>{}
 const choice=(name,values)=>`<div class="v-choices">${values.map(([k,label])=>`<button data-${name}="${esc(k)}">${esc(label)}</button>`).join('')}</div>`
 const reset=`<button id="vReset" title="Начать сначала" aria-label="Начать сначала">${icon(RotateCcw,17)}</button>`
 const pane=(title,body)=>`<div class="v-pane"><div class="v-caption">${title}${reset}</div>${body}</div>`
 function html(v){
  switch(v.type){
   case 'sshRoute':return sshPanel()
   case 'nodeVars':return nodePanel()
   case 'targets':return targetPanel(v,{icon,formatCode})
   case 'experiment':return pane('Модель · '+esc(v.label),`<div class="v-body">
     ${choice('input',v.values.map((value,i)=>[String(i),value||'Без значения']))}
     ${v.editable?`<input id="vEdit" aria-label="${esc(v.label)}" placeholder="Введи своё значение" maxlength="42" autocomplete="off">`:''}
     <div aria-live="polite"><div class="v-example"><small>${esc(v.resultLabel||'Результат')}</small><pre id="vResult"></pre></div>
     <div id="vStatus"></div></div></div>`)
   case 'scene': return '<div class="v-picture"></div>'
   case 'walk':return `<div class="d-code v-walk"><div class="d-caption">${esc(v.name)}
    <button class="d-compact" id="docCopy" title="Скопировать пример" aria-label="Скопировать пример">${icon(Copy,17)}</button></div>
    <pre>${v.text.split('\n').map((line,i)=>`<span class="v-line" data-line="${i+1}">${formatCode(line)}</span>`).join('')}</pre></div>`
   case 'fix':return `<div class="d-code v-fix">
    <div class="v-path">${esc(v.name)}</div>
    <div class="v-wrong"><b>До исправления</b><pre>${formatCode(v.before)}</pre></div>
    <div class="v-right"><b>После исправления</b><pre>${formatCode(v.after)}</pre></div>
    <div class="v-outcome">${icon(Check,19)}${esc(v.result)}${v.logs?'<button id="vLog">Полный вывод</button>':''}</div></div>`
   case 'model':return pane('Модель · copy',`
    <div class="v-body">
     <div class="v-pair"><span>Нужная версия</span>${choice('version',[['v1','v1'],['v2','v2']])}</div>
     <div class="v-strip"><div>Переменная<b id="vTarget"></b></div>${icon(ArrowRight,26)}<div>label.txt<b id="vDisk"></b></div></div>
     <div class="v-actions"><button class="secondary" id="vPlan">План</button><button class="primary" id="vApply">Применить</button></div>
     <div id="vStatus" aria-live="polite"></div>
    </div>`)
   case 'preview':return pane('Модель · debug',`<div class="v-body">
    <div class="v-pair"><span>Значение release</span>${choice('release',[['v1','v1'],['v2','v2']])}</div>
    ${choice('syntax',[['var','Подстановка'],['number','Постоянная'],['word','Текст']])}
    <div class="v-example" aria-live="polite"><small>Задача</small><pre id="vSource"></pre><small>Сообщение в журнале</small><pre id="vOutput"></pre></div>
    </div>`)
   case 'site':return pane('Модель · две копии сайта',`<div class="v-body">
     <div class="v-windows">${['blue','green'].map(name=>`<div class="v-window"><div><i></i><i></i><i></i><strong>${name}</strong></div><small>Ответ сайта</small><b>Сборка</b><span id="v-${name}"></span></div>`).join('')}</div>
     <div id="vStatus" aria-live="polite"></div>
     <button id="vPublish" class="primary"></button>
    </div>`)
   case 'progress':{
    const done=progress()
    return `<div class="v-pane"><div class="v-caption">Прогресс на этом компьютере <strong>${done.length} / 15</strong></div><div class="v-body"><div class="v-grid">${Array.from({length:15},(_,i)=>{
     const n=String(i+1).padStart(2,'0'),ok=done.includes(n)
     return `<button data-lesson="${i+1}" class="${ok?'v-done':''}" aria-label="Урок ${n}${ok?', пройден':''}">${n}${ok?icon(Check,16):''}</button>`
    }).join('')}</div><div class="v-hint">Нажмите на номер для перехода к заданию. Скриншот для сдачи сделайте в «Итогах курса».</div></div></div>`
   }
   default:return ''
  }
 }
 function attach(v,openLesson){
  move=()=>{}
  const area=$('docPage')
  const items=attr=>Array.from(area.querySelectorAll('[data-'+attr+']'))
  const mark=(attr,k)=>items(attr).forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]===String(k)))
  const set=(id,value)=>$(id).textContent=value
  if(v.type==='sshRoute')move=mountSSH(area,{icon,formatCode})
  if(v.type==='nodeVars')move=mountNodeVars(area,{icon,formatCode})
  if(v.type==='targets')move=mountTargets(area,v,{icon,formatCode})
  if(v.logs)$('vLog').onclick=()=>openOutput(v.logs,v.name)
  if(v.type==='experiment'){
   const field=$('vEdit')
   function paint(value){
    mark('input',v.values.indexOf(value))
    const [result,reason]=v.run(value)
    set('vResult',result)
    set('vStatus',reason)
   }
   if(field)field.oninput=()=>paint(field.value.trim())
   for(const b of items('input'))b.onclick=()=>{
    const value=v.values[b.dataset.input]
    if(field)field.value=value
    paint(value)
   }
   $('vReset').onclick=()=>items('input')[0].click()
   $('vReset').click()
  }
  if(v.type==='walk'||v.type==='scene'){
   const drawing=v.type==='scene',steps=drawing?v.frames:v.steps
   let i=0
   area.querySelector('.d-copy').insertAdjacentHTML('beforeend',`<div class="v-stage">
    <div class="v-bar">
    <button id="vPrev" aria-label="Предыдущий шаг" title="Предыдущий шаг (↑)">${icon(ChevronLeft,18)}</button>
    ${steps.map((s,j)=>`<button data-frame="${j}" aria-label="Шаг ${j+1}">${j+1}</button>`).join('')}
    <button id="vNext" aria-label="Следующий шаг" title="Следующий шаг (↓)">${icon(ChevronRight,18)}</button>
    </div>
    <div aria-live="polite" class="v-text"><b id="vLabel"></b> <span id="vExplain"></span></div>
   </div>`)
   function paint(n){
    i=Math.max(0,Math.min(steps.length-1,n))
    const [a,b,c]=steps[i]
    if(drawing)area.querySelector('.v-picture').innerHTML=diagram(v.id,i)
    else items('line').forEach(line=>line.classList.toggle('marked',+line.dataset.line>=a&&+line.dataset.line<=b))
    set('vLabel',drawing?a:a===b?'Строка '+a:'Строки '+a+'–'+b)
    set('vExplain',drawing?b:c)
    mark('frame',i)
    $('vPrev').disabled=i===0
    $('vNext').disabled=i===steps.length-1
   }
   move=delta=>{paint(i+delta);return true}
   $('vNext').onclick=()=>move(1)
   $('vPrev').onclick=()=>move(-1)
   for(const btn of items('frame'))btn.onclick=()=>paint(+btn.dataset.frame)
   for(const line of items('line'))line.onclick=()=>paint(steps.findIndex(([a,b])=>+line.dataset.line>=a&&+line.dataset.line<=b))
   paint(0)
  }
  if(v.type==='preview'){
   let release,syntax
   function paint(){
    mark('release',release);mark('syntax',syntax)
    const value={var:'{{ release }}',number:'v1',word:'release'}[syntax]
    set('vSource','msg: "Версия '+value+'"')
    set('vOutput','Версия '+(syntax==='var'?release:value))
   }
   for(const el of items('release'))el.onclick=()=>{release=el.dataset.release;paint()}
   for(const el of items('syntax'))el.onclick=()=>{syntax=el.dataset.syntax;paint()}
   $('vReset').onclick=()=>{release='v1';syntax='var';paint()}
   $('vReset').click()
  }
  if(v.type==='model'){
   let disk,target
   function paint(action){
    const changed=disk!==target
    let status=changed?'Версии различаются. Что покажет план?':'Версии совпадают. Нужна ли запись?'
    if(action==='plan')status=changed?'План · changed=1. Записи пока не было.':'План · changed=0. Запись не нужна.'
    if(action==='apply'){
     disk=target
     status=changed?'changed=1 · Файл обновлён. Повтори запуск.':'changed=0 · Файл уже в нужном состоянии.'
    }
    mark('version',target)
    set('vTarget',target);set('vDisk',disk);set('vStatus',status)
   }
   for(const btn of items('version'))btn.onclick=()=>{target=btn.dataset.version;paint()}
   $('vPlan').onclick=()=>paint('plan')
   $('vApply').onclick=()=>paint('apply')
   $('vReset').onclick=()=>{disk='v1';target='v2';paint()}
   $('vReset').click()
  }
  if(v.type==='site'){
   let i
   function paint(){
    set('v-blue','Версия '+(i===0?'v1':'v2'))
    set('v-green','Версия '+(i<2?'v1':'v2'))
    set('vStatus',['Готова версия v2. Оба сервера пока отвечают старой версией.','Повторный запрос может попасть на green и вернуть старую страницу.','Проверили оба адреса. Теперь каждый сервер отвечает версией v2.'][i])
    set('vPublish',['Обновить только blue','Обновить и green','Сначала'][i])
   }
   $('vPublish').onclick=()=>{i=(i+1)%3;paint()}
   $('vReset').onclick=()=>{i=0;paint()}
   $('vReset').click()
  }
  if(v.type==='progress')for(const el of items('lesson'))el.onclick=()=>openLesson(+el.dataset.lesson)
 }
 return {html,attach,move:delta=>move(delta)}
}
