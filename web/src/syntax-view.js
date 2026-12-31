import './syntax.css'
import {ArrowLeft,Check,ChevronLeft,ChevronRight,Copy,FileText,SquareTerminal,X} from 'lucide'
import {syntaxFor} from './syntax.js'
import {taskIntro} from './task-syntax.js'
import {introSnippets} from './syntax-intro.js'
import {taskSnippets} from './syntax-task-fragments.js'
import {exampleFragment} from './syntax-example.js'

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
  visual.parentElement.classList.add('syntax-slide')
  const prefix=inline?'syntax':'quickSyntax'
  const heading=copy.querySelector('h1,h3')
  const task=full.find(p=>p.id===page.id&&p.key===9)
  const pages=[]
  for(const {kind,label,rows} of example.groups){
   const parts=Math.ceil(rows.length/4)
   for(let i=0;i<parts;i++){
    const offset=n=>Math.ceil(n*rows.length/parts)
    pages.push({kind,label,part:i,rows:rows.slice(offset(i),offset(i+1))})
   }
  }
  copy.insertAdjacentHTML('beforeend',`<div class="syntax-controls">
    <div class="syntax-pager">
     <button aria-label="Предыдущая часть разбора">${icon(ChevronLeft,18)}</button>
     <span aria-live="polite"></span>
     <button aria-label="Следующая часть разбора">${icon(ChevronRight,18)}</button>
    </div>
    <button class="syntax-toggle" id="${prefix}Example" aria-controls="${prefix}Code" aria-expanded="false"></button>
   </div>`)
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
  visual.innerHTML=`<div class="syntax-pair">
    <div class="d-code syntax-fragment">
     <div class="d-caption">${icon(FileText,16)}<span></span>${copyButton('Скопировать фрагмент')}</div>
     <pre></pre>
    </div>
    <div class="d-table syntax-table" id="${prefix}Table"></div>
   </div>
   <div class="syntax-pair syntax-run" id="${prefix}Code" hidden>${files.length?source:''}${commands}</div>`
  const pager=copy.querySelector('.syntax-pager')
  const [prev,next]=pager.querySelectorAll('button')
  const toggle=copy.querySelector('.syntax-toggle')
  const pair=visual.querySelector('.syntax-pair')
  const fragment=pair.querySelector('.syntax-fragment')
  const pre=fragment.querySelector('pre')
  const table=pair.querySelector('.syntax-table')
  const run=visual.querySelector('.syntax-run')
  const picker=run.querySelector('select')
  function file(){
   run.querySelector('.syntax-source pre').innerHTML=formatCode(files[picker?.selectedIndex||0][1])
  }
  if(files.length)file()
  if(picker)picker.onchange=file
  let index=0
  // Only link literal matches. Some rows describe indentation or a general rule.
  function linkRows(){
   for(const row of table.querySelectorAll('tbody tr')){
    const token=row.cells[0].textContent
    if(token.length<2)continue
    const word=/^\w+$/.test(token)?new RegExp('\\b'+token+'\\b'):null
    const matches=Array.from(pre.children).filter(line=>word?word.test(line.textContent):line.textContent.includes(token))
    if(!matches.length)continue
    row.tabIndex=0
    const highlight=active=>{
     for(const line of matches)line.classList.toggle('syntax-match',active)
    }
    row.onmouseenter=row.onfocus=()=>highlight(true)
    row.onmouseleave=row.onblur=()=>highlight(row.matches(':hover,:focus'))
   }
  }
  function context(){
   const kind=pages[index].kind
   const demo=!run.hidden||kind==='example'
   heading.textContent=demo?example.title:kind==='task'?task.title:page.title
   lead.hidden=demo
   if(!demo)lead.textContent=kind==='task'?taskIntro[example.id]:page.lead
   note.textContent=demo?example.note:page.notes
  }
  function paint(value){
   index=Math.max(0,Math.min(pages.length-1,value))
   const {kind,label,part,rows}=pages[index]
   const snippet=kind==='intro'?{label:'Пример',text:introSnippets[example.id]}:
    kind==='task'?{label:'Фрагмент к заданию',text:taskSnippets[example.id][part]}:
    exampleFragment(example,part)
   fragment.querySelector('span').textContent=snippet.label
   pre.innerHTML=formatCode(snippet.text).split('\n').map(line=>`<span>${line}</span>`).join('\n')
   table.innerHTML=`<table><thead><tr><th>${esc(label)}</th><th>Как читать</th></tr></thead>
    <tbody>${rows.map(([token,text])=>`<tr><td>${esc(token)}</td><td>${esc(text)}</td></tr>`).join('')}</tbody></table>`
   linkRows()
   pager.querySelector('span').textContent=(index+1)+' / '+pages.length
   prev.disabled=index===0
   next.disabled=index===pages.length-1
   context()
  }
  function showRun(active){
   pair.hidden=active
   run.hidden=!active
   pager.hidden=active||pages.length===1
   toggle.setAttribute('aria-expanded',active)
   toggle.innerHTML=active?icon(ArrowLeft,17)+'К разбору':icon(SquareTerminal,17)+'Запуск и вывод'
   context()
  }
  toggle.onclick=()=>showRun(run.hidden)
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
  showRun(false)
  return delta=>{
   if(!run.hidden&&picker){
    picker.selectedIndex=Math.min(files.length-1,Math.max(0,picker.selectedIndex+delta))
    file()
   }else if(run.hidden)paint(index+delta)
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
