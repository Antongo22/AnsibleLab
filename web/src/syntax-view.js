import './syntax.css'
import {Check,ChevronLeft,ChevronRight,Copy,FileText,SquareTerminal,X} from 'lucide'
import {syntaxFor} from './syntax.js'
import {taskIntro} from './task-syntax.js'

export function setupSyntax({root,full,icon,esc,formatCode}){
 const dialog=document.createElement('dialog')
 dialog.id='syntaxDialog'
 dialog.setAttribute('aria-labelledby','syntaxHeading')
 root.append(dialog)
 const copyButton=label=>`<button class="syntax-copy" title="${label}" aria-label="${label}">${icon(Copy,16)}</button>`

 // Both the in-deck card and the overlay have independent navigation.
 function mount(parent,page,inline){
  const example=page.visual
  const files=Object.entries(example.files||{})
  const copy=parent.querySelector('.d-copy')
  const lead=copy.querySelector('p')
  const note=parent.querySelector('[data-syntax-note],#docNotes p')
  const visual=parent.querySelector('.d-visual')
  const prefix=inline?'syntax':'quickSyntax'
  const heading=copy.querySelector('h1,h3')
  const task=full.find(p=>p.id===page.id&&p.key===9)
  const pages=[]
  for(const {kind,label,rows} of example.groups){
   const parts=Math.ceil(rows.length/4)
   for(let i=0;i<parts;i++){
    const offset=n=>Math.ceil(n*rows.length/parts)
    pages.push({kind,label,rows:rows.slice(offset(i),offset(i+1))})
   }
  }
  const controls=`<div class="syntax-controls">
    <div class="v-choices">
     <button id="${prefix}Explain" aria-pressed="true" aria-controls="${prefix}Table">Разбор</button>
     <button id="${prefix}Example" aria-pressed="false" aria-controls="${prefix}Code">Код и вывод</button>
    </div>
    <div class="syntax-pager">
     <button aria-label="Предыдущая часть разбора">${icon(ChevronLeft,18)}</button>
     <span aria-live="polite"></span>
     <button aria-label="Следующая часть разбора">${icon(ChevronRight,18)}</button>
    </div></div>`
  const terminal=(title,code)=>`<div class="d-caption">${icon(SquareTerminal,16)} ${esc(title)}
    ${copyButton('Скопировать команду')}</div><pre>${esc(code)}</pre>`
  const commands=`<div class="d-code syntax-commands">
   ${example.prepare?terminal('В другом терминале · до Ctrl+C',example.prepare):''}
   ${terminal('Из папки AnsibleLab'+(example.setup.includes('./lab up')?' · нужен Docker':''),example.commands)}
   <div class="d-out">Фрагмент вывода</div><pre>${esc(example.out)}</pre></div>`
  const source=`<div class="d-code syntax-source">
    <div class="d-caption">${icon(FileText,16)}
     ${example.fragment?'Фрагмент · ':''}${files.length>1?`<select aria-label="Файл примера">${files.map(([name])=>`<option>${esc(name)}</option>`).join('')}</select>`:esc(files[0]?.[0]||'')}
     ${copyButton('Скопировать код примера')}</div><pre></pre></div>`
  visual.innerHTML=controls+`<div class="d-table syntax-table" id="${prefix}Table"></div>
   <div id="${prefix}Code" hidden>${files.length?source:commands}</div>`
  if(files.length)copy.insertAdjacentHTML('beforeend',commands)
  const pager=visual.querySelector('.syntax-pager')
  const [prev,next]=pager.querySelectorAll('button')
  const [explain,exampleBtn]=visual.querySelectorAll('.v-choices button')
  const table=visual.querySelector('.syntax-table')
  const code=visual.querySelector('#'+prefix+'Code')
  const shell=copy.querySelector('.syntax-commands')
  const picker=visual.querySelector('select')
  function file(){
   visual.querySelector('.syntax-source pre').innerHTML=formatCode(files[picker?.selectedIndex||0][1])
  }
  if(files.length)file()
  if(picker)picker.onchange=file
  let index=0,showCode=false
  function context(){
   const kind=showCode?'example':pages[index].kind
   if(kind==='example'){
    heading.textContent=example.title
    lead.textContent=example.note
    if(showCode&&shell)note.textContent=example.note
    else if(!example.setup.length)note.textContent='У каждой команды есть действие и номер урока. В примере выбран урок 01, поэтому первая строка вывода совпадает с заголовком этого урока.'
    else if(showCode)note.textContent='Первые строки показывают подготовку окружения. Ниже видны сама команда и фрагмент её вывода. На слайде данные уже подготовлены.'
    else note.textContent='На вкладке «Код и вывод» можно сопоставить строки примера с результатом.'+
     (files.length>1?' В списке над кодом доступны все файлы этого примера.':' Вернувшись к разбору, ты окажешься на той же части таблицы.')
   }else{
    heading.textContent=kind==='task'?task.title:page.title
    lead.textContent=kind==='task'?taskIntro[example.id]:page.lead
    note.textContent=page.notes
   }
  }
  function paint(value){
   index=Math.max(0,Math.min(pages.length-1,value))
   const {label,rows}=pages[index]
   table.innerHTML=`<table><thead><tr><th>${esc(label)}</th><th>Как читать</th></tr></thead>
    <tbody>${rows.map(([token,text])=>`<tr><td>${esc(token)}</td><td>${esc(text)}</td></tr>`).join('')}</tbody></table>`
   pager.querySelector('span').textContent=(index+1)+' / '+pages.length
   prev.disabled=index===0
   next.disabled=index===pages.length-1
   context()
  }
  function toggle(active){
   showCode=active
   explain.setAttribute('aria-pressed',!active)
   exampleBtn.setAttribute('aria-pressed',active)
   pager.hidden=active||pages.length===1
   table.hidden=active
   code.hidden=!active
   if(shell)shell.hidden=!active
   lead.hidden=active&&!!shell
   copy.classList.toggle('has-commands',active&&!!shell)
   context()
  }
  explain.onclick=()=>toggle(false)
  exampleBtn.onclick=()=>toggle(true)
  prev.onclick=()=>paint(index-1)
  next.onclick=()=>paint(index+1)
  for(const button of parent.querySelectorAll('.syntax-copy')){
   button.onclick=async()=>{
    const pre=button.parentNode.nextElementSibling
    try{
     await navigator.clipboard.writeText(pre.textContent)
     button.innerHTML=icon(Check,16)
     setTimeout(()=>button.innerHTML=icon(Copy,16),1300)
    }catch{
     window.getSelection().selectAllChildren(pre)
     button.title='Текст выделен. Скопируй его вручную.'
    }
   }
  }
  paint(0)
  if(shell)shell.hidden=true
  pager.hidden=pages.length===1
  return delta=>{
   if(showCode&&picker){
    picker.selectedIndex=Math.min(files.length-1,Math.max(0,picker.selectedIndex+delta))
    file()
   }else if(!showCode)paint(index+delta)
   else return false
   return true
  }
 }
 let moveCard,moveDialog
 function attach(parent,page){
  moveCard=page.visual.type==='syntax'?mount(parent,page,true):null
 }
 function open(item,title){
  const page=full.find(p=>p.id===item.id&&p.key===7)||{
   title:'Команды тренажёра',lead:'Вызов ./lab learn 1 показывает текст первого урока. Число после действия выбирает номер задания.',
   notes:'Проверка выполняет плейбук с собственными входными данными и повторяет запуск. Обычный запуск позволяет сначала увидеть результат своих изменений.',
   visual:syntaxFor('home')
  }
  dialog.innerHTML=`<div class="modalHead"><h2 id="syntaxHeading">Разбор синтаксиса · ${esc(title)}</h2>
   <button class="d-compact" aria-label="Закрыть разбор синтаксиса">${icon(X)}</button></div>
   <div class="d-slide">
    <div class="d-copy"><h3>${esc(page.title)}</h3><p>${esc(page.lead)}</p></div>
    <div class="d-visual"></div>
   </div><p data-syntax-note></p>`
  dialog.querySelector('.modalHead button').onclick=()=>dialog.close()
  moveDialog=mount(dialog,page,false)
  dialog.showModal()
  dialog.scrollTop=0
 }
 function key(e){
  if(!dialog.open)return false
  if(e.key==='Escape'||e.code==='KeyS'){
   e.preventDefault()
   dialog.close()
  }else if(e.target.tagName!=='SELECT'&&/^Arrow/.test(e.key)){
   e.preventDefault()
   moveDialog(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)
  }
  return true
 }
 return {attach,open,key,move:delta=>moveCard?.(delta),close:()=>dialog.open&&dialog.close()}
}
