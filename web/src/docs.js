import './docs.css'
import {syllabus,locationLabel} from './syllabus.js'
import {course} from './course'
import {Presentation,BookOpenText,Maximize,Minimize,PanelLeft,ArrowLeft,ArrowRight,X,CircleHelp,CircleCheck,SquareTerminal,Network,Bell,User,Lock,FileText,ListTree,Server,Laptop,Code2,Play,NotebookPen,Copy,Check} from 'lucide'

const symbols={laptop:Laptop,server:Server,list:ListTree,code:Code2,file:FileText,terminal:SquareTerminal,check:CircleCheck,network:Network,bell:Bell,user:User,lock:Lock,play:Play}
const steps=['Разбор','Пример','Демонстрация']
const total=syllabus.length*steps.length
const perTopic=steps.length
const num=i=>String(i).padStart(2,'0')

export function setupDocs({icon,esc,openLesson,current}){
 const $=id=>document.getElementById(id)
 const root=$('docs'),open=$('openDocs')
 const button=(id,svg,label,cls='')=>`<button id="${id}" class="${cls}" title="${label}" aria-label="${label}">${icon(svg,18)}<span>${label}</span></button>`
 const compact=(id,svg,label)=>button(id,svg,label,'d-compact')
 let topic=1,step=0,show=false,revealed=false,notes=true,returnTo=null,resume=null
 const chapter=()=>syllabus[topic-1]
 const entry=()=>chapter().slides[step]
 const lookup=id=>Math.max(1,syllabus.findIndex(c=>c.id===id)+1)
 const index=()=>(topic-1)*perTopic+step
 const url=()=>`#${show?'show':'docs'}/${chapter().id}/${step+1}`
 const route=()=>/^#(docs|show)(?:\/([a-z]+|\d{1,2})(?:\/(\d))?)?$/.exec(location.hash)
 const focus=id=>$(id)?.focus({preventScroll:true})
 open.innerHTML=icon(Presentation,18)+'<span>Документация</span>'
 root.innerHTML=`
  <div class="d-head">
    ${compact('docMenu',PanelLeft,'Содержание')}
    <div class="d-brand"><img src="/mark.svg" width="30" height="30" alt="">Ansible<span>Lab</span></div>
    <div class="d-breadcrumb">Документация</div>
    <div class="d-actions">
     ${button('docPresent',Presentation,'Начать показ','primary')}
     ${button('docRead',BookOpenText,'К чтению')}
     ${compact('docFull',Maximize,'На весь экран (F)')}
     ${compact('docClose',X,'Закрыть документацию')}
    </div>
  </div>
  <div id="docTopics" aria-label="Содержание лекций" role="navigation">
    ${syllabus.map(({title,id,section},i)=>(section?`<h3>${section}</h3>`:'')+
     `<button data-topic="${id}"><span>${num(i+1)}</span>${esc(title)}</button>`).join('')}
  </div>
  <button id="docShade" aria-label="Скрыть содержание"></button>
  <div class="d-work">
    <div class="d-top">
     <div id="docTopic"></div>
     <div id="docSteps">${steps.map((s,i)=>`<button data-step="${i}">${s}</button>`).join('')}</div>
    </div>
    <div id="docScroll">
     <div id="docPage" tabindex="-1" aria-labelledby="slideTitle"></div>
    </div>
    <div class="d-foot">
     ${button('docPractice',Code2,'К практике')}
     ${button('docToggleNotes',NotebookPen,'Пояснение')}
     <div class="d-shortcuts"><kbd>←</kbd><kbd>→</kbd> Слайды <kbd>A</kbd> Ответ <kbd>F</kbd> Весь экран</div>
     <div class="d-nav">
       ${compact('docPrev',ArrowLeft,'Предыдущий слайд (←)')}
       <span id="docCounter" aria-live="polite"></span>
       ${compact('docNext',ArrowRight,'Следующий слайд (→)')}
     </div>
     <div id="docLine"></div>
    </div>
  </div>`

 function formatCode(text){
  return text.split('\n').map(line=>{
   if(line.trim().startsWith('#'))return '<i>'+esc(line)+'</i>'
   const key=line.match(/^(\s*(?:- )?[\w.]+:)(.*)$/)
   const part=(key?key[2]:line).split(/({{.*?}}|{%.*?%})/g).map((token,i)=>i%2?`<em>${esc(token)}</em>`:esc(token)).join('')
   return (key?'<b>'+esc(key[1])+'</b>':'')+part
  }).join('\n')
 }
 function visual(v){
  if(v.type==='flow')return `<ol class="d-flow">${v.steps.map(([symbol,name,detail])=>
   `<li><div>${icon(symbols[symbol],26)}</div><span><b>${esc(name)}</b><small>${esc(detail)}</small></span></li>`).join('')}</ol>`
  if(v.type==='table')return `<div class="d-table"><table>${v.rows.map((row,i)=>{
   const tag=i?'td':'th'
   return '<tr>'+row.map(value=>`<${tag}>${esc(value)}</${tag}>`).join('')+'</tr>'
  }).join('')}</table></div>`
  const demo=v.type==='demo'
  return `<div class="d-code"><div class="d-caption">${icon(demo?SquareTerminal:FileText,17)}
   ${demo?'Терминал · '+locationLabel(chapter().id,step):esc(v.name)}${compact('docCopy',Copy,demo?'Скопировать команды':'Скопировать пример')}</div>
   ${demo?`<pre>${v.commands.split('\n').map(line=>'<b>❯ </b>'+esc(line)).join('\n')}</pre>
    <div class="d-out">Пример результата</div><pre>${esc(v.result)}</pre>`:`<pre>${formatCode(v.text)}</pre>`}
   </div>`
 }
 function render(){
  const item=entry()
  root.classList.toggle('presenting',show)
  root.classList.remove('topicsOpen')
  $('docMenu').setAttribute('aria-expanded','false')
  $('docTopic').innerHTML=`<span>Тема ${num(topic)}</span> ${esc(chapter().title)}`
  for(const el of root.querySelectorAll('[data-topic]'))el.setAttribute('aria-current',el.dataset.topic===chapter().id?'page':'false')
  for(const el of root.querySelectorAll('[data-step]'))el.setAttribute('aria-current',+el.dataset.step===step?'step':'false')
  $('docPage').innerHTML=`
   <div class="d-slide">
    <div class="d-copy">
     <div class="d-eyebrow"><span></span>${steps[step]} · ${num(step+1)} / 03</div>
     <h1 id="slideTitle">${esc(item.title)}</h1>
     <p>${esc(item.lead)}</p>
    </div>
    <div class="d-visual">${visual(item.visual)}</div>
   </div>
   <div id="docNotes"><div>${icon(NotebookPen,17)} Пояснение</div><p>${esc(item.notes)}</p></div>
   <div class="d-quiz">
    <div>${icon(CircleHelp,22)}<strong>${esc(item.question)}</strong></div>
    <button id="docReveal" aria-controls="docAnswer"></button>
    <p id="docAnswer" hidden>${esc(item.answer)}</p>
   </div>`
  $('docReveal').title='Показать или скрыть ответ (A)'
  $('docReveal').onclick=toggleAnswer
  if($('docCopy'))$('docCopy').onclick=async e=>{
   const el=e.currentTarget
   try{
    await navigator.clipboard.writeText(item.visual.text||item.visual.commands)
    el.innerHTML=icon(Check,17)
    setTimeout(()=>el.innerHTML=icon(Copy,17),1600)
   }catch{
    const range=document.createRange()
    range.selectNodeContents(root.querySelector('.d-code pre'))
    window.getSelection().removeAllRanges()
    window.getSelection().addRange(range)
    el.title='Текст выделен. Скопируй его вручную.'
   }
  }
  $('docCounter').innerHTML=`<b>${num(index()+1)}</b> / ${total}`
  $('docPrev').disabled=index()===0
  $('docNext').disabled=index()===total-1
  $('docLine').style.width=(index()+1)/total*100+'%'
  $('docPractice').querySelector('span').textContent='К практике '+num(chapter().lesson)
  $('docPractice').setAttribute('aria-label','Перейти к уроку '+num(chapter().lesson))
  document.title=item.title+' · AnsibleLab'
  updateAnswer()
  updateNotes()
  $('docScroll').scrollTop=0
  const active=$('docTopics').querySelector('[aria-current="page"]')
  if(active.offsetTop<$('docTopics').scrollTop || active.offsetTop+active.offsetHeight>$('docTopics').scrollTop+$('docTopics').clientHeight)
   $('docTopics').scrollTop=active.offsetTop-70
 }
 function updateAnswer(){
  $('docAnswer').hidden=!revealed
  $('docReveal').textContent=revealed?'Скрыть ответ':'Показать ответ'
  $('docReveal').setAttribute('aria-expanded',revealed)
 }
 function toggleAnswer(){
  revealed=!revealed
  updateAnswer()
  if(revealed)$('docAnswer').scrollIntoView?.({block:'nearest'})
 }
 function updateNotes(){
  $('docNotes').hidden=show&&!notes
  $('docToggleNotes').setAttribute('aria-pressed',notes)
 }
 function display(nextTopic,nextStep,present,push=false){
  if(!syllabus[nextTopic-1]?.slides[nextStep])return
  if(root.hidden){
   returnTo=document.activeElement
   for(const el of document.querySelectorAll('body > header,body > main,body > aside'))el.inert=true
   document.body.classList.add('docs-open')
   root.hidden=false
  }
  if(!show||!present)notes=true
  topic=nextTopic;step=nextStep;show=present;revealed=false
  localStorage.setItem('docs.last',chapter().id+'/'+step)
  if(location.hash!==url())history[push?'pushState':'replaceState'](null,'',url())
  render()
  focus('docPage')
 }
 function jump(i){
  if(i>=0&&i<total)display(1+Math.floor(i/perTopic),i%perTopic,show)
 }
 function hide(){
  if(root.hidden)return
  if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{})
  root.hidden=true
  show=false
  document.body.classList.remove('docs-open')
  for(const el of document.querySelectorAll('body > header,body > main,body > aside'))el.inert=false
  document.title=course[current()-1][0]+' · AnsibleLab'
  returnTo?.focus({preventScroll:true})
 }
 function exit(practice){
  if(practice)resume={topic,step,show}
  hide()
  if(practice){
   history.replaceState(null,'','#'+num(current()))
   openLesson(chapter().lesson)
  }else history.replaceState(null,'','#'+num(current()))
 }
 function fromURL(){
  const match=route()
  if(!match){hide();return false}
  const id=match[2]||'start'
  display(lookup(/^\d+$/.test(id)?num(id):id),Math.max(0,Math.min(perTopic-1,(+match[3]||1)-1)),match[1]==='show')
  return true
 }
 function mode(){
  display(topic,step,!show)
 }
 function menu(){
  $('docMenu').setAttribute('aria-expanded',root.classList.toggle('topicsOpen'))
 }
 async function screen(){
  if(!document.fullscreenEnabled)return
  try{
   if(document.fullscreenElement===root)await document.exitFullscreen()
   else await root.requestFullscreen()
  }catch{
   $('docFull').title='Используй полноэкранный режим браузера'
  }
 }
 $('docToggleNotes').title='Показать или скрыть пояснение (N)'
 $('docFull').hidden=!document.fullscreenEnabled
 if(!document.fullscreenEnabled)root.querySelector('.d-shortcuts').innerHTML='<kbd>←</kbd><kbd>→</kbd> Слайды <kbd>A</kbd> Ответ'
 document.addEventListener('fullscreenchange',()=>{
  const full=document.fullscreenElement===root
  $('docFull').innerHTML=icon(full?Minimize:Maximize,18)
  $('docFull').title=full?'Выйти из полноэкранного режима (F)':'На весь экран (F)'
  $('docFull').setAttribute('aria-label',$('docFull').title)
 })
 open.onclick=()=>{
  if(resume&&syllabus[resume.topic-1].lesson===current()){
   display(resume.topic,resume.step,resume.show,true)
  }else{
   const [id,last]=(localStorage.getItem('docs.last')||'start/0').split('/')
   const i=lookup(id)
   display(i,syllabus[i-1].slides[+last]?+last:0,false,true)
  }
  resume=null
 }
 $('docTopics').onclick=e=>{
  const btn=e.target.closest('[data-topic]')
  if(btn)display(lookup(btn.dataset.topic),0,show)
 }
 $('docSteps').onclick=e=>{
  const btn=e.target.closest('[data-step]')
  if(btn)display(topic,+btn.dataset.step,show)
 }
 $('docNext').onclick=()=>jump(index()+1)
 $('docPrev').onclick=()=>jump(index()-1)
 $('docMenu').onclick=$('docShade').onclick=menu
 $('docRead').onclick=$('docPresent').onclick=mode
 $('docFull').onclick=screen
 $('docClose').onclick=()=>exit(false)
 $('docPractice').onclick=()=>exit(true)
 $('docToggleNotes').onclick=()=>{
  notes=!notes
  updateNotes()
  if(notes)$('docNotes').scrollIntoView?.({block:'nearest'})
 }
 document.addEventListener('keydown',e=>{
  if(root.hidden||e.ctrlKey||e.altKey||e.metaKey)return
  const key=e.key
  if(key==='Escape'){
   if(root.classList.contains('topicsOpen'))menu()
   else if(show)mode()
   else exit(false)
  }else if(key==='ArrowRight'||key==='PageDown'||(key===' '&&e.target.tagName!=='BUTTON'))jump(index()+1)
  else if(key==='ArrowLeft'||key==='PageUp')jump(index()-1)
  else if(key==='Home')jump(0)
  else if(key==='End')jump(total-1)
  else if(e.code==='KeyF')screen()
  else if(e.code==='KeyA')toggleAnswer()
  else if(e.code==='KeyN'&&show)$('docToggleNotes').click()
  else return
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 return {fromURL}
}
