import './syntax.css'
import {ArrowLeft,Check,ChevronLeft,ChevronRight,Copy,FileText,SquareTerminal,X} from 'lucide'
import {syntaxFor} from './syntax.js'
import {taskIntro} from './task-syntax.js'
import {introLines,introSnippets} from './syntax-intro.js'
import {taskSnippets} from './syntax-task-fragments.js'
import {examplePages} from './syntax-example.js'
import {exampleNotes,taskNotes} from './syntax-notes.js'
import {openOutput,writeOutput} from './output-view.js'
import firstLesson from '../../lessons/01.md'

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
  const examples=examplePages(example)
  const pages=[]
  for(const {kind,label,rows} of example.groups){
   const parts=Math.ceil(rows.length/4)
   for(let i=0;i<parts;i++){
    const offset=n=>Math.ceil(n*rows.length/parts)
    const section={label,rows:rows.slice(offset(i),offset(i+1))}
    if(kind==='intro'){
     pages.push({...section,title:page.title,lead:page.lead,note:page.notes,
      sources:[{label:'Пример',text:introSnippets[example.id],lines:introLines[example.id]}]})
    }else if(kind==='task'){
     pages.push({...section,title:task.title,lead:taskIntro[example.id],note:taskNotes[example.id][i],
      sources:[taskSnippets[example.id][i]]})
    }else{
     pages.push({...section,title:example.title,note:exampleNotes[example.id][i],sources:examples[i]})
    }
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
  const last=example.steps.at(-1)
  const filename=last.command.startsWith('cat ')?last.command.split('/').at(-1):''
  const commands=`<div class="d-code syntax-commands${example.prepare?' with-server':''}">
   ${example.prepare?terminal('В другом терминале · до Ctrl+C',example.prepare):''}
   ${terminal('Из папки AnsibleLab'+(example.setup.includes('./lab up')?' · нужен Docker':''),example.commands)}
   <div class="log-bar"><span>${filename?'Файл '+esc(filename):'Строк в выводе · '+example.out.split('\n').length}</span>
    <button class="log-expand">Полный вывод</button></div>
   <pre class="run-log" tabindex="0" aria-label="Результат запуска"></pre></div>`
  const source=`<div class="d-code syntax-source">
    <div class="d-caption">${icon(FileText,16)}
     ${files.length>1?`<select aria-label="Файл примера">${files.map(([name])=>`<option>${esc(name)}</option>`).join('')}</select>`:esc(files[0]?.[0]||'')}
     ${copyButton('Скопировать код примера')}</div><pre></pre></div>`
  const block=(name)=>`<div class="d-code syntax-block ${name}" hidden>
    <div class="d-caption">${icon(FileText,16)}<span></span><small></small>${copyButton('Скопировать код')}</div>
    <pre></pre></div>`
  visual.innerHTML=`<div class="syntax-pair">
    <div class="syntax-files">${block('syntax-fragment')}${block('syntax-related')}</div>
    <div class="syntax-reading">
     <div class="d-table syntax-table" id="${prefix}Table"></div>
     ${block('syntax-extra')}
    </div>
   </div>
   <div class="syntax-pair syntax-run" id="${prefix}Code" hidden>${files.length?source:''}${commands}</div>`
  const pager=copy.querySelector('.syntax-pager')
  const [prev,next]=pager.querySelectorAll('button')
  const toggle=copy.querySelector('.syntax-toggle')
  const pair=visual.querySelector('.syntax-pair')
  const blocks=Array.from(pair.querySelectorAll('.syntax-block'))
  const table=pair.querySelector('.syntax-table')
  const run=visual.querySelector('.syntax-run')
  writeOutput(run.querySelector('.run-log'),filename?last.output:example.out)
  run.querySelector('.log-expand').onclick=()=>openOutput(example.transcript,example.title)
  const picker=run.querySelector('select')
  function file(){
   run.querySelector('.syntax-source pre').innerHTML=formatCode(files[picker?.selectedIndex||0][1])
  }
  if(files.length)file()
  if(picker)picker.onchange=file
  let index=0
  function lineLabel(numbers){
   if(!numbers.length)return ''
   if(numbers.length===1)return 'Строка '+numbers[0]
   const ranges=[]
   for(const n of numbers){
    const last=ranges.at(-1)
    if(last&&n===last[1]+1)last[1]=n
    else ranges.push([n,n])
   }
   return 'Строки '+ranges.map(([a,b])=>a===b?a:a+'–'+b).join(', ')
  }
  function showBlock(box,source,links){
   box.hidden=!source
   if(!source){
    box.querySelector('pre').replaceChildren()
    return
   }
   const {label,text,lines}=source
   const pre=box.querySelector('pre')
   box.querySelector('.d-caption span').textContent=label
   // Keep the entire file in place between pages. Line numbers are generated
   // in CSS, so the clipboard receives the original indentation and newlines.
   if(pre.textContent!==text){
    pre.innerHTML=formatCode(text).split('\n').map((line,i)=>
     `<span class="syntax-line" data-line="${i+1}">${line}</span>`).join('\n')
   }
   const active=new Set(lines.flat().filter(Boolean))
   Array.from(pre.children).forEach((line,i)=>{
    line.classList.remove('syntax-match')
    line.classList.toggle('syntax-current',active.has(i+1))
   })
   box.querySelector('small').textContent=lineLabel([...active].sort((a,b)=>a-b))
   lines.forEach((ref,i)=>{
    for(const n of Array.isArray(ref)?ref:[ref])if(n)links[i].push(pre.children[n-1])
   })
  }
  function linkRows(sources){
   const rows=Array.from(table.querySelectorAll('tbody tr'))
   const links=rows.map(()=>[])
   const [main,other,extra]=sources
   // Keep short files together. A long companion file gets its own space
   // beneath the table, so neither file needs a separate scrolling pane.
   const stacked=other&&(extra||main.text.split('\n').length+other.text.split('\n').length<=10)
   showBlock(blocks[0],main,links)
   showBlock(blocks[1],stacked?other:null,links)
   showBlock(blocks[2],stacked?extra:other,links)
   const highlight=index=>{
    for(const el of pair.querySelectorAll('.syntax-match'))el.classList.remove('syntax-match')
    for(const line of links[index]||[])line.classList.add('syntax-match')
   }
   rows.forEach((row,i)=>{
    row.tabIndex=0
    row.onclick=()=>row.focus({preventScroll:true})
    row.onmouseenter=row.onfocus=()=>highlight(i)
    row.onmouseleave=row.onblur=()=>highlight(rows.findIndex(tr=>tr.matches(':hover,:focus')))
   })
  }
  function context(){
   const current=run.hidden?pages[index]:example
   heading.textContent=current.title
   lead.hidden=!current.lead
   lead.textContent=current.lead||''
   note.textContent=current.note
  }
  function paint(value){
   index=Math.max(0,Math.min(pages.length-1,value))
   const {label,rows,sources}=pages[index]
   table.innerHTML=`<table><thead><tr><th>${esc(label)}</th><th>Как читать</th></tr></thead>
    <tbody>${rows.map(([token,text])=>`<tr><td>${esc(token)}</td><td>${esc(text)}</td></tr>`).join('')}</tbody></table>`
   linkRows(sources)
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
   visual:syntaxFor('home',[],firstLesson)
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
