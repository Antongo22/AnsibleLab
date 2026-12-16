import {diagram} from './diagrams.js'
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
   case 'scene': return '<div class="v-picture"></div>'
   case 'walk':return `<div class="d-code v-walk"><div class="d-caption">${esc(v.name)}
    <button class="d-compact" id="docCopy" title="Скопировать пример" aria-label="Скопировать пример">${icon(Copy,17)}</button></div>
    <pre>${v.text.split('\n').map((line,i)=>`<span class="v-line" data-line="${i+1}">${formatCode(line)}</span>`).join('')}</pre></div>`
   case 'fix':return `<div class="d-code v-fix">
    <div class="v-path">${esc(v.name)}</div>
    <div class="v-wrong"><b>До исправления</b><pre>${formatCode(v.before)}</pre></div>
    <div class="v-right"><b>После исправления</b><pre>${formatCode(v.after)}</pre></div>
    <div class="v-outcome">${icon(Check,19)}${esc(v.result)}</div></div>`
   case 'model':return pane('Модель · copy',`
    <div class="v-body">
     <div class="v-pair"><span>Нужная версия</span>${choice('version',[['v1','v1'],['v2','v2']])}</div>
     <div class="v-strip"><div>Переменная<b id="vTarget"></b></div>${icon(ArrowRight,26)}<div>label.txt<b id="vDisk"></b></div></div>
     <div class="v-actions"><button class="secondary" id="vPlan">План</button><button class="primary" id="vApply">Применить</button></div>
     <div id="vStatus" aria-live="polite"></div>
    </div>`)
   case 'preview':return pane('Модель · debug',`<div class="v-body">
    <div class="v-pair"><span>Значение room</span>${choice('room',[['204','204'],['305','305']])}</div>
    ${choice('syntax',[['var','Подстановка'],['number','Число'],['word','Текст']])}
    <div class="v-example" aria-live="polite"><small>Задача</small><pre id="vSource"></pre><small>Сообщение в журнале</small><pre id="vOutput"></pre></div>
    </div>`)
   case 'site':return pane('Сайт колледжа · модель',`<div class="v-body">
     <div class="v-windows">${['blue','green'].map(name=>`<div class="v-window"><div><i></i><i></i><i></i><strong>${name}</strong></div><small>Сегодня · 10:00</small><b>Информатика</b><span id="v-${name}"></span></div>`).join('')}</div>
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
   let room,syntax
   function paint(){
    mark('room',room);mark('syntax',syntax)
    const value={var:'{{ room }}',number:'204',word:'room'}[syntax]
    set('vSource','msg: "Кабинет '+value+'"')
    set('vOutput','Кабинет '+(syntax==='var'?room:value))
   }
   for(const el of items('room'))el.onclick=()=>{room=el.dataset.room;paint()}
   for(const el of items('syntax'))el.onclick=()=>{syntax=el.dataset.syntax;paint()}
   $('vReset').onclick=()=>{room='204';syntax='var';paint()}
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
    set('v-blue','Кабинет '+(i===0?204:305))
    set('v-green','Кабинет '+(i<2?204:305))
    set('vStatus',['Пару перенесли в 305. Пока оба сервера показывают старый кабинет.','У двух студентов разные ответы. На green ещё старая страница.','Оба сервера показывают кабинет 305. Теперь сравним, как это автоматизировать.'][i])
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
