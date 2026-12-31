import {setupSyntax} from './syntax-view.js'
import {setupPractice} from './practice-view.js'
import {demoSources} from './demo-sources.js'
import {mountDemo} from './output-view.js'
import {setupCompanion} from './companion.js'
import {setupReading} from './reading-view.js'
import {setupLessonPicker} from './lesson-picker.js'
import './docs.css'
import {locationLabel} from './syllabus.js'
import {chapters,full,lessonPlan,sections,address} from './deck.js'
import {setupVisuals} from './visuals.js'
import {terms} from './terms.js'
import './visuals.css'
import {course} from './course'
import {Braces,BookA,Clock3,Presentation,BookOpenText,Maximize,Minimize,PanelLeft,ArrowLeft,ArrowRight,X,CircleHelp,CircleCheck,SquareTerminal,Network,Bell,User,Lock,FileText,ListTree,Server,Laptop,Code2,Play,NotebookPen,Copy,Check} from 'lucide'

const symbols={laptop:Laptop,server:Server,list:ListTree,code:Code2,file:FileText,terminal:SquareTerminal,check:CircleCheck,network:Network,bell:Bell,user:User,lock:Lock,play:Play}
const num=i=>String(i).padStart(2,'0')

export function setupDocs({icon,esc,md,openLesson,current,progress,results,loadSolution}){
 const $=id=>document.getElementById(id)
 const root=$('docs'),open=$('openDocs')
 const button=(id,svg,label,cls='')=>`<button id="${id}" class="${cls}" title="${label}" aria-label="${label}">${icon(svg,18)}<span>${label}</span></button>`
 const compact=(id,svg,label)=>button(id,svg,label,'d-compact')
 let pages=full,pos=0,show=false,revealed=false,notes=true,returnTo=null,resume=null,detour=null
 const entry=()=>pages[pos]
 const chapter=()=>chapters[entry().chapter]
 const paced=()=>pages===lessonPlan
 const url=()=>paced()?'#'+(show?'class':'plan')+'/'+(pos+1):'#'+(show?'show':'docs')+'/'+address(entry())
 const practiceNumber=()=>entry().id==='home'?course.findIndex((_,i)=>!progress().includes(num(i+1)))+1:entry().lesson
 const visuals=setupVisuals({icon,esc,formatCode,progress})
 const focus=id=>$(id)?.focus({preventScroll:true})
 open.innerHTML=icon(Presentation,18)+'<span>Документация</span>'
 $('lessonSlides').innerHTML=icon(Presentation,16)+'<span class="long">Презентация урока</span><span class="short">Слайды</span>'
 $('lessonSlides').onclick=()=>openFull(num(current()),1,false,true)
 root.innerHTML=`
  <div class="d-head">
    ${compact('docMenu',PanelLeft,'Содержание')}
    <div class="d-brand"><img src="/mark.svg" width="30" height="30" alt="">Ansible<span>Lab</span></div>
    <div class="d-breadcrumb">Документация</div>
    <div class="d-actions">
     ${button('docClass',Clock3,'Лекция на пару','secondary')}
     ${button('docPresent',Presentation,'Начать показ','primary')}
     ${button('docRead',BookOpenText,'К чтению')}
     ${compact('docFull',Maximize,'На весь экран (F)')}
     ${compact('docClose',X,'Закрыть документацию')}
    </div>
  </div>
  <div id="docTopics" aria-label="Содержание лекций" role="navigation"></div>
  <button id="docShade" aria-label="Скрыть содержание"></button>
  <div class="d-work">
    <div class="d-top">
     <div class="d-context">
      <button id="docLessons" aria-haspopup="dialog" aria-controls="docPicker">${icon(ListTree,17)}Все уроки</button>
      <div id="docTopic"></div>
     </div>
     <div id="docSteps"></div>
    </div>
    <div id="docScroll">
     <div id="docPage" tabindex="-1" aria-labelledby="slideTitle"></div>
    </div>
    <div class="d-foot">
     ${button('docPractice',Code2,'К заданию')}
     ${button('docBash',SquareTerminal,'Код и Bash')}
     ${button('docSyntaxQuick',Braces,'Разбор синтаксиса')}
     ${button('docTheory',BookOpenText,'Теория')}
     ${button('docTerms',BookA,'Словарь')}
     ${button('docToggleNotes',NotebookPen,'Пояснение')}
     <div class="d-shortcuts"><kbd>←</kbd><kbd>→</kbd> Слайды <span id="docStepKeys"><kbd>↑</kbd><kbd>↓</kbd> Шаги</span> <kbd>A</kbd> Ответ <span id="docFullKeys"><kbd>F</kbd> Весь экран</span></div>
     <div class="d-nav">
       ${compact('docPrev',ArrowLeft,'Предыдущий слайд (←)')}
       <span id="docCounter" aria-live="polite"></span>
       ${compact('docNext',ArrowRight,'Следующий слайд (→)')}
     </div>
     <div id="docLine"></div>
    </div>
  </div>
  <dialog id="docDictionary" aria-labelledby="termTitle">
   <div class="modalHead"><h2 id="termTitle">Словарь Ansible</h2>${compact('termClose',X,'Закрыть словарь')}</div>
   <input type="search" id="termSearch" aria-label="Найти термин" placeholder="Поиск по названию и объяснению" autocomplete="off">
   <div id="termList"></div>
  </dialog>`

 const syntax=setupSyntax({root,full,icon,esc,formatCode})
 const practice=setupPractice({root,full,icon,esc,formatCode})
 $('docSyntaxQuick').title='Разбор синтаксиса (S)'
 $('docSyntaxQuick').onclick=()=>syntax.open(entry(),chapter().title)
 const companion=setupCompanion({root,icon,esc,md})
 const reading=setupReading({root,icon,esc,formatCode,loadSolution})
 const lessonPicker=setupLessonPicker({root,icon,esc,course,num,choose:id=>{
  if(paced())detour={pos,show}
  openFull(id,1,show)
 }})
 $('docLessons').onclick=()=>lessonPicker.open(entry().id)
 $('docBash').title='Построчный разбор с примерами на Bash (B)'
 $('docBash').onclick=()=>reading.open(entry().id)
 $('docTheory').onclick=()=>companion.open(entry().lesson)
 const normalize=text=>text.toLowerCase().replaceAll('ё','е')
 const dictionary=terms.map(([name,definition,keys])=>({
  keys:keys.map(normalize),text:normalize([name,definition,...keys].join(' ')),
  html:`<dt>${esc(name)}</dt><dd>${esc(definition)}</dd>`
 }))
 function showTerms(){
  const query=normalize($('termSearch').value.trim())
  const page=normalize($('docPage').querySelector('.d-slide').textContent+' '+$('docNotes').textContent)
  const related=[],other=[]
  for(const term of dictionary){
   if(query&&!term.text.includes(query))continue
   const list=term.keys.some(key=>page.includes(key))?related:other
   list.push(term.html)
  }
  const group=(title,rows)=>rows.length?`<h3>${title}</h3><dl>${rows.join('')}</dl>`:''
  $('termList').innerHTML=group('К этому слайду',related)+group(related.length?'Другие термины':'Термины курса',other)||
   '<p>Совпадений нет. Попробуй ввести часть слова.</p>'
  $('termList').scrollTop=0
 }
 $('docTerms').title='Словарь (G)'
 $('docTerms').onclick=()=>{
  $('termSearch').value=''
  showTerms()
  $('docDictionary').showModal()
  focus('termSearch')
 }
 $('termSearch').oninput=showTerms
 $('termClose').onclick=()=>$('docDictionary').close()

 function formatCode(text){
  return text.split('\n').map(line=>{
   if(line.trim().startsWith('#'))return '<i>'+esc(line)+'</i>'
   const key=line.match(/^(\s*(?:- )?[\w.]+:)(.*)$/)
   const part=(key?key[2]:line).split(/({{.*?}}|{%.*?%})/g).map((token,i)=>i%2?`<em>${esc(token)}</em>`:esc(token)).join('')
   return (key?'<b>'+esc(key[1])+'</b>':'')+part
  }).join('\n')
 }
 function visual(v){
  if(v.type==='syntax'||v.type==='practice')return ''
  const widget=visuals.html(v)
  if(widget)return widget
  if(v.type==='flow')return `<ol class="d-flow">${v.steps.map(([symbol,name,detail])=>
   `<li><div>${icon(symbols[symbol],26)}</div><span><b>${esc(name)}</b><small>${esc(detail)}</small></span></li>`).join('')}</ol>`
  if(v.type==='table')return `<div class="d-table"><table>${v.rows.map((row,i)=>{
   const tag=i?'td':'th'
   return '<tr>'+row.map(value=>`<${tag}>${esc(value)}</${tag}>`).join('')+'</tr>'
  }).join('')}</table></div>`
  const demo=v.type==='demo'
  const files=demo&&demoSources[entry().id]
  const commandLabel=demo?'Терминал · '+esc(v.location||locationLabel(entry().id,entry().key-1)):esc(v.name)
  const label=files?`<select id="demoPick" aria-label="Команды и файлы примера">
    <option value="">${commandLabel} · файлы</option>
    ${Object.keys(files).map(name=>`<option>${esc(name)}</option>`).join('')}</select>`:commandLabel
  return `<div class="d-code${files?' demo-files':''}${v.compact?' demo-compact':''}"><div class="d-caption">${icon(demo?SquareTerminal:FileText,17)}
   ${label}${compact('docCopy',Copy,demo?'Скопировать команды':'Скопировать пример')}</div>
   ${demo?'<div class="demo-output"></div>':`<pre>${formatCode(v.text)}</pre>`}
   ${files?'<pre class="demo-file" hidden></pre>':''}
   </div>`
 }
 function renderMenu(){
  const item=entry()
  if($('docTopics').dataset.mode!==String(paced())){
   $('docTopics').dataset.mode=String(paced())
   $('docTopics').innerHTML=paced()?lessonPlan.map((page,i)=>{
    const part=sections[page.block]
    return (lessonPlan[i-1]?.block!==page.block?`<h3>${part.title} · ${part.minutes} мин</h3>`:'')+
     `<button data-pos="${i}"><span>${num(i+1)}</span>${esc(page.title)}</button>`
   }).join(''):chapters.map(({title,id,section})=>(section?`<h3>${section}</h3>`:'')+
    `<button data-topic="${id}"><span>${/^\d+$/.test(id)?'Урок '+id:icon(BookOpenText,16)}</span>${esc(title)}</button>`).join('')
  }
  for(const el of $('docTopics').querySelectorAll('button')){
   const active=paced()?+el.dataset.pos===pos:el.dataset.topic===item.id
   el.setAttribute('aria-current',active?'page':'false')
  }
  const group=full.filter(p=>p.id===item.id)
  $('docTopic').innerHTML=paced()?`<span>Блок ${item.block+1} / ${sections.length}</span> ${esc(sections[item.block].title)}`:
   `<span>${/^\d+$/.test(item.id)?'Урок '+item.id:item.id==='home'?'После пары':'Теория'}</span> ${esc(chapter().title)}`
  $('docSteps').innerHTML=paced()?`<span class="d-time">${icon(Clock3,16)} ${sections[item.block].minutes} мин на блок</span>
   ${item.id==='home'?'':'<button id="docDemo" title="Пример по теме (D)">Пример по теме</button>'}
   <button id="docDeep">Вся тема ${icon(ArrowRight,15)}</button>`:
   group.map(page=>`<button data-step="${page.key}" aria-current="${page===item?'step':'false'}">${page.tab}</button>`).join('')
  $('docClass').innerHTML=paced()?icon(BookOpenText,17)+'<span>Все темы</span>':
   detour?icon(ArrowLeft,17)+'<span>К лекции</span>':icon(Clock3,17)+'<span>Лекция на пару</span>'
  $('docClass').title=paced()?'Открыть полную версию':detour?'Вернуться к слайду '+(detour.pos+1):'Начать лекцию на 90 минут'
  $('docClass').setAttribute('aria-label',$('docClass').title)
  // The short lecture is the main action. A reference slide can also be presented on its own.
  $('docClass').className=paced()?'secondary':'primary'
  $('docPresent').className=paced()?'primary':'secondary'
  const presentLabel=paced()?'Начать показ':'Показ отсюда'
  $('docPresent').querySelector('span').textContent=presentLabel
  $('docPresent').title=presentLabel
  $('docPresent').setAttribute('aria-label',presentLabel)
  $('docStepKeys').hidden=!['scene','walk','practice','syntax','targets','nodeVars','sshRoute'].includes(item.visual.type)
  root.querySelector('.d-breadcrumb').textContent=paced()?'Лекция · 90 мин':'Документация'
  if($('docDeep'))$('docDeep').onclick=()=>expandTopic(show)
  if($('docDemo'))$('docDemo').onclick=()=>practice.open(item)
  return paced()?chapter().title+' · '+item.tab:item.tab+' · '+num(group.indexOf(item)+1)+' / '+num(group.length)
 }
 function render(){
  $('outputDialog')?.close()
  const item=entry()
  root.classList.toggle('presenting',show)
  root.classList.toggle('paced',paced())
  root.classList.remove('topicsOpen')
  $('docMenu').setAttribute('aria-expanded','false')
  const kicker=renderMenu()
  $('docPage').innerHTML=`
   <div class="d-slide">
    <div class="d-copy">
     <div class="d-eyebrow"><span></span>${esc(kicker)}</div>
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
  const sshIntro=item.id==='10'&&[1,6].includes(item.key)
  const sshGuide=item.id==='keys'&&[1,8].includes(item.key)
  if(sshIntro||sshGuide){
   const link=document.createElement('button')
   link.className='ssh-link'
   link.innerHTML=(sshIntro?'Вход по SSH и создание ключа':item.key===1?'Как создать ключ':'К уроку 10')+icon(ArrowRight,18)
   link.onclick=()=>{
    if(paced())detour={pos,show}
    if(sshIntro)openFull('keys',1,show)
    else if(item.key===1)openFull('keys',2,show)
    else openFull('10',1,show)
   }
   $('docPage').querySelector('.d-copy').append(link)
  }
  syntax.attach($('docPage'),item)
  practice.attach($('docPage'),item)
  $('docSyntaxQuick').hidden=item.visual.type==='syntax'
  visuals.attach(item.visual,lesson=>exit(true,lesson))
  $('docReveal').title='Показать или скрыть ответ (A)'
  $('docReveal').onclick=toggleAnswer
  if(item.visual.type==='demo')mountDemo($('docPage').querySelector('.demo-output'),item.visual.steps,item.title)
  const picker=$('demoPick')
  if(picker)picker.onchange=()=>{
   const file=$('docPage').querySelector('.demo-file')
   const content=demoSources[item.id][picker.value]
   file.hidden=!content
   $('docPage').querySelector('.demo-output').hidden=!!content
   file.innerHTML=content?formatCode(content.trimEnd()):''
   $('docCopy').title=content?'Скопировать файл':'Скопировать команды'
   $('docCopy').setAttribute('aria-label',$('docCopy').title)
   focus('docPage')
  }
  if($('docCopy'))$('docCopy').onclick=async e=>{
   const el=e.currentTarget
   try{
    await navigator.clipboard.writeText(picker?.value?demoSources[item.id][picker.value]:item.visual.text||item.visual.commands)
    el.innerHTML=icon(Check,17)
    setTimeout(()=>el.innerHTML=icon(Copy,17),1600)
   }catch{
    const range=document.createRange()
    range.selectNodeContents($('docPage').querySelector(picker?.value?'.demo-file':'.d-code pre'))
    window.getSelection().removeAllRanges()
    window.getSelection().addRange(range)
    el.title='Текст выделен. Скопируй его вручную.'
   }
  }
  $('docCounter').innerHTML=`<b>${num(pos+1)}</b> / ${pages.length}`
  $('docPrev').disabled=pos===0
  $('docNext').disabled=pos===pages.length-1
  $('docLine').style.width=(pos+1)/pages.length*100+'%'
  $('docTheory').hidden=!/^\d+$/.test(item.id)
  $('docBash').hidden=!/^\d+$/.test(item.id)
  const lesson=practiceNumber()
  const label=lesson?'К заданию '+num(lesson):'Итоги курса'
  $('docPractice').querySelector('span').textContent=label
  $('docPractice').setAttribute('aria-label',label)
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
 function display(list,i,present,push=false){
  if(!list[i])return
  lessonPicker.close()
  reading.close()
  if(root.hidden){
   // A restored exercise can still be at /. Back should reopen that exercise.
   if(push&&!location.hash)history.replaceState(null,'','#'+num(current()))
   returnTo=document.activeElement
   for(const el of document.querySelectorAll('body > header,body > main,body > aside'))el.inert=true
   document.body.classList.add('docs-open')
   root.hidden=false
  }
  if(!show||!present)notes=true
  pages=list;pos=i;show=present;revealed=false
  if(paced())detour=null
  else localStorage.setItem('docs.last',entry().id+'/'+(entry().key-1))
  if(location.hash!==url())history[push?'pushState':'replaceState'](null,'',url())
  render()
  focus('docPage')
 }
 function jump(i){
  display(pages,i,show)
 }
 function hide(){
  if(root.hidden)return
  lessonPicker.close()
  $('outputDialog')?.close()
  syntax.close()
  practice.close()
  companion.close()
  reading.close()
  if($('docDictionary').open)$('docDictionary').close()
  if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{})
  root.hidden=true
  show=false
  document.body.classList.remove('docs-open')
  for(const el of document.querySelectorAll('body > header,body > main,body > aside'))el.inert=false
  document.title=course[current()-1][0]+' · AnsibleLab'
  returnTo?.focus({preventScroll:true})
 }
 function exit(practice,lesson=practiceNumber()){
  if(practice)resume={pages,pos,show,lesson:lesson||current()}
  else {resume=null;detour=null}
  hide()
  history.replaceState(null,'','#'+num(current()))
  if(practice){
   if(lesson)openLesson(lesson)
   else results()
  }
 }
 function openFull(id,key,present=false,push=false){
  const idx=full.findIndex(p=>p.id===id&&p.key===key)
  display(full,idx<0?0:idx,present,push)
 }
 function expandTopic(present){
  detour={pos,show}
  openFull(entry().id,entry().key,present)
 }
 function fromURL(){
  const plan=/^#(class|plan)(?:\/(\d+))?$/.exec(location.hash)
  if(plan){
   const i=Number(plan[2])-1
   display(lessonPlan,lessonPlan[i]?i:0,plan[1]==='class')
   return true
  }
  const match=/^#(docs|show)(?:\/([a-z]+|\d{1,2})(?:\/(\d))?)?$/.exec(location.hash)
  if(!match){hide();return false}
  const id=match[2]
  if(!id)display(full,0,match[1]==='show')
  else openFull(/^\d+$/.test(id)?num(id):id,+match[3]||1,match[1]==='show')
  return true
 }
 function mode(){
  display(pages,pos,!show)
 }
 function menu(){
  const expanded=root.classList.toggle('topicsOpen')
  $('docMenu').setAttribute('aria-expanded',expanded)
  if(expanded)$('docTopics').querySelector('[aria-current=page]').scrollIntoView?.({block:'nearest'})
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
 $('docFullKeys').hidden=!document.fullscreenEnabled
 document.addEventListener('fullscreenchange',()=>{
  const full=document.fullscreenElement===root
  $('docFull').innerHTML=icon(full?Minimize:Maximize,18)
  $('docFull').title=full?'Выйти из полноэкранного режима (F)':'На весь экран (F)'
  $('docFull').setAttribute('aria-label',$('docFull').title)
 })
 open.onclick=()=>{
  if(resume&&resume.lesson===current()){
   display(resume.pages,resume.pos,resume.show,true)
  }else{
   const saved=localStorage.getItem('docs.last')
   if(saved){
    const [id,last]=saved.split('/')
    openFull(id,+last+1,false,true)
   }else display(full,0,false,true)
  }
  resume=null
 }
 $('docClass').onclick=()=>{
  if(paced())expandTopic(false)
  else if(detour)display(lessonPlan,detour.pos,detour.show)
  else display(lessonPlan,0,true)
 }
 $('docTopics').onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  jump(paced()?+btn.dataset.pos:full.findIndex(p=>p.id===btn.dataset.topic))
 }
 $('docSteps').onclick=e=>{
  const btn=e.target.closest('[data-step]')
  if(btn)openFull(entry().id,+btn.dataset.step,show)
 }
 $('docNext').onclick=()=>jump(pos+1)
 $('docPrev').onclick=()=>jump(pos-1)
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
  if(lessonPicker.key(e))return
  if($('outputDialog')?.open){
   if(e.key==='Escape'){
    e.preventDefault()
    $('outputDialog').close()
   }
   return
  }
  if(e.target.matches?.('.log-scroll,.run-log')&&['ArrowUp','ArrowDown','Home','End','PageUp','PageDown',' '].includes(e.key))return
  if(reading.key(e)||syntax.key(e)||companion.key(e)||(!$('docDictionary').open&&practice.key(e)))return
  if(e.target.id==='vEdit'||e.target.tagName==='SELECT'){
   if(e.key==='Escape')focus('docPage')
   return
  }
  const key=e.key
  if($('docDictionary').open){
   if(key==='Escape'){
    e.preventDefault()
    $('docDictionary').close()
   }
   return
  }
  if(key==='Escape'){
   if(root.classList.contains('topicsOpen'))menu()
   else if(show)mode()
   else exit(false)
  }else if(key==='ArrowRight'||key==='PageDown'||(key===' '&&e.target.tagName!=='BUTTON'))jump(pos+1)
  else if(key==='ArrowLeft'||key==='PageUp')jump(pos-1)
  else if(key==='ArrowDown'||key==='ArrowUp'){
   const delta=key==='ArrowDown'?1:-1
   if(!syntax.move(delta)&&!visuals.move(delta))return
  }
  else if(key==='Home')jump(0)
  else if(key==='End')jump(pages.length-1)
  else if(e.code==='KeyF')screen()
  else if(e.code==='KeyD'&&$('docDemo'))$('docDemo').click()
  else if(e.code==='KeyB'&&!$('docBash').hidden)$('docBash').click()
  else if(e.code==='KeyS')$($('docSyntaxQuick').hidden?'syntaxExample':'docSyntaxQuick').click()
  else if(e.code==='KeyT'&&!$('docTheory').hidden)$('docTheory').click()
  else if(e.code==='KeyG')$('docTerms').click()
  else if(e.code==='KeyA')toggleAnswer()
  else if(e.code==='KeyN'&&show)$('docToggleNotes').click()
  else return
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 return {fromURL,example:(n,key)=>openFull(num(n),key,false,true)}
}
