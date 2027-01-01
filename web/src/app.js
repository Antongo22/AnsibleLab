import {parseLesson,readingSections} from './lesson.js'
import {mountRoleFlow} from './role-flow.js'
import './style.css'
import {workshop,exampleCode} from './workshop.js'
import {prepare} from './preparation.js'
import {solutionView,bindSolution} from './solution.js'
import {setupDocs} from './docs'
import {setupEditorFiles} from './editor-files.js'
import {setupEditorContext} from './editor-context.js'
import {setupEditorHelp} from './editor-help.js'
import {course} from './course'
import MarkdownIt from 'markdown-it'
import {EditorState,RangeSetBuilder} from '@codemirror/state'
import {Decoration,ViewPlugin,EditorView,keymap,lineNumbers,highlightActiveLine,highlightActiveLineGutter,drawSelection} from '@codemirror/view'
import {history,defaultKeymap,historyKeymap,indentWithTab} from '@codemirror/commands'
import {highlightSelectionMatches,searchKeymap} from '@codemirror/search'
import {yaml} from '@codemirror/lang-yaml'
import {syntaxHighlighting,HighlightStyle,indentUnit,bracketMatching,StreamLanguage} from '@codemirror/language'
import {tags} from '@lezer/highlight'
import {PanelLeft,ChevronRight,BookOpen,Moon,Sun,Laptop,Check,Clock3,ListChecks,Lightbulb,ChevronLeft,ArrowRight,RotateCcw,Maximize2,Minimize2,Play,CircleCheck,Ellipsis,SquareTerminal,FolderOpen,Trash2,ChevronDown,ChevronUp,X,Copy,Settings2,BookOpenText,Square,LoaderCircle,CloudCheck,Cloud,Server,Code2,ExternalLink,CircleAlert,Info,Monitor,CheckCheck} from 'lucide'

const $=id=>document.getElementById(id)
const html=(id,content)=>$(id).innerHTML=content
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(svg,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg.map(([tag,attr])=>`<${tag} ${Object.entries(attr).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`
const md=new MarkdownIt({html:false,linkify:false})
const num=n=>String(n).padStart(2,'0')
const token=document.querySelector('[name="lab-token"]').content
let n=1, lab, progress=[], hosts={}, tab=0, editor, file, states={}, params={}, timer, saving, busy=false, job, loading=false, consoleMode=0
let completed=null, noticeTimer, lastOutput='', finalMessage=''
async function api(path,body={}){
 const response=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Lab-Token':token},body:JSON.stringify(body)})
 const value=await response.json()
 if(!response.ok) throw Error(value.error||'Ошибка подключения')
 return value
}
function notice(msg){
 clearTimeout(noticeTimer)
 $('toast').textContent=msg
 $('toast').hidden=false
 noticeTimer=setTimeout(()=>$('toast').hidden=true,5300)
}
const report=error=>notice(error.message==='Failed to fetch'?'Сервер недоступен. Запусти ./lab web и обнови страницу.':error.message)
const click=(id,fn)=>$(id).onclick=async e=>{try{await fn(e)}catch(error){report(error)}}
function modal(title,content){
 $('modalTitle').textContent=title
 html('modalBody',content)
 if(!$('modal').open)$('modal').showModal()
 $('modalBody').scrollTop=0
 enhance($('modalBody'))
}
function close(){$('modal').close()}
function codebox(code){return `<pre><code>${esc(code)}</code></pre>`}
function enhance(el){
 el.querySelectorAll('pre').forEach(pre=>{
  const copy=document.createElement('button')
  copy.className='copy icon'
  copy.title='Скопировать'
  copy.setAttribute('aria-label','Скопировать')
  copy.innerHTML=icon(Copy,16)
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(pre.querySelector('code').textContent);copy.innerHTML=icon(Check,16);setTimeout(()=>copy.innerHTML=icon(Copy,16),1600)}
   catch{notice('Выдели текст и скопируй его вручную.')}
  }
  pre.append(copy)
 })
 el.querySelectorAll('a[href]').forEach(a=>{
  const href=a.getAttribute('href')
  a.onclick=async e=>{
   e.preventDefault()
   const reference=Object.keys(lab.references).find(path=>href===path||href==='../'+path)
   if(reference){close();switchFile(reference);return}
   if(href.includes('inventory.yml')){modal('inventory.yml',codebox((await api('guide')).inventory));return}
   if(href.includes('README.md')){close();document.body.classList.remove('folded');document.body.classList.add('drawer');return}

   if(href.includes('work/')){
    const name=Object.keys(lab.files).find(name=>href.endsWith('/'+name))
    if(name){close();switchFile(name);return}
   }
   const lesson=href.match(/^(\d\d)\.md$/)
   if(lesson){close();go(+lesson[1]);return}
   notice('Относительный путь в AnsibleLab • '+href)
  }
 })
}

const highlight=HighlightStyle.define([
 {tag:[tags.propertyName,tags.attributeName,tags.labelName],color:'#83baff'},
 {tag:[tags.string,tags.special(tags.string)],color:'#a7e6bd'},
 {tag:[tags.keyword,tags.bool,tags.null],color:'#cfabff'},
 {tag:tags.number,color:'#ffca90'},
 {tag:[tags.comment],color:'#8997af',fontStyle:'italic'},
 {tag:[tags.punctuation,tags.separator,tags.operator,tags.meta],color:'#abbad6'}
])
function templateMarks(view){
 const builder=new RangeSetBuilder()
 for(const {from,to} of view.visibleRanges){
  for(const match of view.state.sliceDoc(from,to).matchAll(/{{.*?}}|{%.*?%}|{#.*?#}/g)){
   const start=from+match.index
   builder.add(start,start+match[0].length,Decoration.mark({class:'jinja-'+({'{':'var','%':'block','#':'note'}[match[0][1]])}))
  }
 }
 return builder.finish()
}
const ini=StreamLanguage.define({
 token(stream){
  if(stream.eatSpace())return null
  if(stream.match(/^[#;].*/))return 'comment'
  if(stream.match(/^\[[^\]]+\]/))return 'keyword'
  if(stream.match(/^\w+(?=\s*=)/))return 'propertyName'
  if(stream.match(/^\d+/))return 'number'
  if(stream.match(/^(true|false)\b/i))return 'bool'
  stream.next()
  return null
 }
})
const jinja=ViewPlugin.fromClass(class {
 constructor(view){this.decorations=templateMarks(view)}
 update(u){if(u.docChanged||u.viewportChanged)this.decorations=templateMarks(u.view)}
},{decorations:p=>p.decorations})
const selectionHelp=setupEditorHelp({icon,esc,
 context:()=>({lesson:num(n),files:lab.files,references:lab.references,params,observations:lab.observations}),
 openSource(name,line){
  if(loading||busy)return
  switchFile(name)
  const doc=editor.state.doc
  const anchor=doc.line(Math.min(line,doc.lines)).from
  editor.dispatch({selection:{anchor},effects:EditorView.scrollIntoView(anchor,{y:'center'})})
  editor.focus()
 }
})
function stateFor(name){
 const reference=lab.references[name]
 const inventory=name==='inventory.yml'||name==='.state/hosts.yml'
 const access=reference?[
  EditorState.readOnly.of(true),EditorView.editable.of(false),
  EditorState.changeFilter.of(()=>false),
  inventory?EditorView.decorations.of(Decoration.set(
   Array.from(reference.text.matchAll(/^ *(web|blue|green|localhost):/gm),
    match=>Decoration.line({class:'inventory-node'}).range(match.index)))):[],
  EditorView.contentAttributes.of({tabindex:'0','aria-readonly':'true'})
 ]:[
  history(),
  EditorView.updateListener.of(u=>{
   if(!u.docChanged)return
   delete lab.observations
   lab.files[name]=u.state.doc.toString()
   updateSaved()
   clearTimeout(timer)
   timer=setTimeout(()=>save().catch(report),550)
  })
 ]
 return EditorState.create({doc:reference?reference.text:lab.files[name],extensions:[
  access,lineNumbers(),highlightActiveLineGutter(),highlightActiveLine(),drawSelection(),highlightSelectionMatches(),bracketMatching(),indentUnit.of('  '),
  name.endsWith('.cfg')?ini:/\.ya?ml$/.test(name)?yaml():jinja,syntaxHighlighting(highlight),
  selectionHelp.extension(name),
  keymap.of([{key:'Mod-s',run(){save().catch(report);return true}},{key:'Mod-Enter',run(){start('run');return true}},...defaultKeymap,...historyKeymap,...searchKeymap,indentWithTab]),
  EditorView.lineWrapping,EditorView.darkTheme.of(true),EditorView.contentAttributes.of({'aria-label':'Редактор '+name,'aria-describedby':reference?'refMode refDescription selectionTip':'selectionTip',spellcheck:'false'})
 ]})
}
const editorFiles=setupEditorFiles({icon,esc,select:switchFile})
const editorContext=setupEditorContext({icon,select:switchFile,refresh:()=>sync().catch(report)})
function switchFile(name,refresh=false){
 if(!Object.hasOwn(lab.files,name)&&!Object.hasOwn(lab.references,name))return
 if(!refresh&&name===file){editorFiles.activate(name);return}
 selectionHelp.dismiss(editor)
 if(editor&&file&&file!==name)states[file]=editor.state
 file=name
 const state=states[name]||stateFor(name)
 if(!editor)editor=new EditorView({state,parent:$('editor')})
 else editor.setState(state)
 editorContext(name,lab,n)
 editorFiles.activate(name)
 $('type').textContent=name.endsWith('.cfg')?'INI':name.endsWith('.j2')?'Jinja2':'YAML'
}
const dirty=()=>lab&&JSON.stringify(lab.files)!==lab.saved
function updateSaved(){
 const s=dirty()
 html('saved',icon(s?Cloud:CloudCheck,16)+`<span>${s?'Сохранить':'Сохранено'}</span>`)
 $('saved').title=s?'Сохранить файлы':'Все файлы сохранены'
 $('saved').classList.toggle('dirty',s)
}
async function save(){
 clearTimeout(timer)
 if(saving)await saving
 if(!dirty()||job)return
 const now=JSON.stringify(lab.files)
 saving=api('save',{lesson:num(n),revision:lab.revision,files:lab.files}).then(({revision,passed})=>{
  progress=passed;completed=null;renderNav()
  lab.revision=revision
  lab.saved=now;updateSaved()
 }).finally(()=>{saving=null})
 await saving
 if(dirty())return save()
}
window.addEventListener('beforeunload',event=>{
 if(dirty()){event.preventDefault();event.returnValue=true}
})
function renderNav(){
 $('submit').classList.toggle('allDone',progress.length===15)
 html('count',`${progress.length}<span> / 15</span>`)
 $('fill').style.width=progress.length/15*100+'%'
 html('course',course.map(([label],i)=>{
  const done=progress.includes(num(i+1))
  const heading=i===0?'Локальная практика':i===9?'Серверы Linux':''
  return (heading?`<h3>${heading}</h3>`:'')+`<button class="lesson ${n===i+1?'active':''} ${done?'done':''}" aria-current="${n===i+1?'step':'false'}">
    <i>${done?icon(Check,12):n===i+1?icon(Play,9):''}</i><span>${num(i+1)}</span>${label}</button>`
 }).join(''))
 $('course').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>go(i+1))
 const remote=n>=10
 const ready=!remote||Object.keys(hosts).length===2
 $('env').classList.toggle('offline',!ready)
 html('env',`<i></i>${remote?(ready?'blue + green':'Поднять стенд'):'localhost'}${icon(ChevronDown,14)}`)
 $('env').title='Среда выполнения'
}
function highlighted(text,name){
 return exampleCode(text,name.endsWith('.cfg')?ini.parser:yaml().language.parser,highlight,esc)
}
function renderReading(){
 const chapter=parseLesson(lab.text)
 const labels=['Задание','Теория','Подсказка']
 html('tabs',labels.map((l,i)=>`<button class="${tab===i?'on':''}">${icon([ListChecks,BookOpen,Lightbulb][i],17)}${l}</button>`).join(''))
 Array.from($('tabs').children).forEach((btn,i)=>btn.onclick=()=>{tab=i;renderReading()})
 if(tab===0){
  html('reading',`<p class="summary">${md.renderInline(chapter.intro)}</p>
    <div class="lesson-links">
     ${n===10?'<button id="docSSH" class="secondary">'+icon(Server,16)+'Вход по SSH и ключи</button>':''}
     <button id="docSyntax" class="secondary">${icon(Code2,16)}Разбор синтаксиса</button>
     <button id="docExample" class="secondary">${icon(BookOpenText,16)}Пример по шагам</button>
     <button id="docMistake">${icon(Lightbulb,16)}Частая ошибка</button>
    </div>
    <h2>Входные данные</h2>${md.render(chapter.input)}
    <h2>Что нужно сделать</h2><div class="assignment">${md.render(chapter.task)}</div>
    <h2>Ожидаемый результат</h2>${md.render(chapter.expected)}
    <details class="self-check"><summary>Проверь себя</summary>${md.render(chapter.check)}</details>`)
  $('reading').querySelector('.assignment ol')?.classList.add('steps')
  if(n===10)click('docSSH',()=>docs.example('keys',1))
  click('docSyntax',()=>docs.example(n,7))
  click('docExample',()=>docs.example(n,4))
  click('docMistake',()=>docs.example(n,5))
 }else if(tab===1){
  const sections=readingSections(chapter)
  html('reading',`<label class="read-index">К разделу<select id="readSection">${sections.map(({title},i)=>`<option value="${i}">${i+1}. ${esc(title.replaceAll('`',''))}</option>`).join('')}</select></label>
   ${sections.map(({title,body},i)=>`<div class="read-part" id="part${i}"><h2>${md.renderInline(title)}</h2>${md.render(body)}</div>`).join('')}`)
  mountRoleFlow($('reading'))
  $('readSection').onchange=e=>{
   const rect=$('part'+e.target.value).getBoundingClientRect()
   $('reading').scrollTop+=rect.top-$('reading').getBoundingClientRect().top-e.target.parentNode.offsetHeight-10
  }
 }else {
  html('reading',`<h2>Подсказка к уроку ${num(n)}</h2>${md.render(chapter.hint)}`)
  if(lab.hasSolution||lab.answer){
   const next=$('reading').querySelector('p:last-child > a:only-child')?.parentElement
   const button=`<p><button class="secondary" id="answer" aria-haspopup="dialog">${icon(Code2)}Показать решение</button></p>`
   if(next)next.insertAdjacentHTML('beforebegin',button)
   else $('reading').insertAdjacentHTML('beforeend',button)
   click('answer',showAnswer)
  }
 }
 $('solution').hidden=!(lab.hasSolution||lab.answer)
 $('reading').onscroll=null
 if(tab===0)workshop({root:$('reading'),n,lab,switchFile,esc,codebox,highlighted,
  showHint:()=>$('tabs').children[2].click()})
 enhance($('reading'));$('reading').scrollTop=0
}
async function showAnswer(event){
 if(loading||busy||!lab)return
 const button=event.currentTarget,current=lab
 button.disabled=true
 try{
  // An already running server from an older checkout sends the answer with the lesson.
  const files=lab.answer||await api('solution',{lesson:num(n)})
  if(lab!==current||busy||loading||!$('docs').hidden||$('modal').open)return
  const code=solutionView({lesson:prepare(n),files,work:lab.files,esc,highlighted})
  const target=n>=10?'Пример выполнится на тех же узлах blue и green.':'Пример выполнится в отдельной папке.'
  modal('Решение · '+course[n-1][0],`<p>Сравни пример со своим кодом. Для зачёта вернись в редактор и нажми «Проверить».</p>
   ${code}<p>${target} Твой код в редакторе сохранится.</p>
   <button class="primary" id="demo">${icon(Play,16)}Запустить пример</button>`)
  bindSolution($('modalBody'),file,(name,line)=>{
   close()
   switchFile(name)
   if(line){
    const anchor=editor.state.doc.line(Math.min(line,editor.state.doc.lines)).from
    editor.dispatch({selection:{anchor},effects:EditorView.scrollIntoView(anchor,{y:'center'})})
   }
   editor.focus()
  })
  click('demo',()=>{close();start('demo')})
 }finally{button.disabled=false}
}
function present(){
 const [title,mins]=course[n-1]
 document.title=title+' · AnsibleLab'
 $('title').textContent=title
 $('num').textContent='Урок '+num(n)
 html('duration',icon(Clock3,14)+mins+' мин')
 $('crumbNum').textContent='Урок '+num(n)
 $('pager').textContent=`${n} из 15`
 $('previous').disabled=n===1
 html('next',(n===15?'К итогам':'Следующий урок')+icon(ArrowRight,16))
 renderNav();renderReading();file=null;states={}
 editorFiles.setFiles(num(n),Object.keys(lab.files),lab.references)
 const first=({4:'ansible.cfg',6:'templates/service.j2',9:'roles/banner/defaults/main.yml',11:'host_vars/green.yml',13:'templates/nginx.conf.j2'})[n]
 switchFile(Object.hasOwn(lab.files,first)?first:'main.yml')
 if(n===4&&!Object.hasOwn(lab.files,'ansible.cfg'))notice('Для работы с ansible.cfg перезапусти ./lab web и обнови страницу.')
 updateSaved()
 lastOutput='';finalMessage='';params={};refreshMenu();displayConsole(0);paintOutput()
}
async function go(index,initial=false){
 if(loading||busy){notice('Сначала дождись завершения запуска.');return}
 document.body.classList.remove('drawer','full')
 if(index===n&&lab)return
 loading=true
 $('editor').inert=true
 try{
  await save()
  const data=await api('lesson',{lesson:num(index)})
  n=index;lab=data;lab.references??={};lab.saved=JSON.stringify(data.files);tab=0
  localStorage.lastLesson=n
  if(!initial&&location.hash!=='#'+num(n))historyPush(n)
  present()
  if(!initial&&innerWidth<=820)window.scrollTo(0,0)
  const active=$('course').querySelector('.active')
  if(active.offsetTop+active.offsetHeight>$('course').scrollTop+$('course').clientHeight||active.offsetTop<$('course').scrollTop)$('course').scrollTop=active.offsetTop-70
 }catch(err){report(err)}finally{loading=false;$('editor').inert=false}
}
function historyPush(index){window.history.pushState(null,'','#'+num(index))}
const docs=setupDocs({icon,esc,md,current:()=>n,openLesson:go,progress:()=>progress,
 loadSolution:lesson=>api('solution',{lesson}),results:()=>showSubmission().catch(report)})
window.onpopstate=()=>{
 if(!docs.fromURL())go(validIndex(location.hash.slice(1))||1,true)
}
function validIndex(v){return +v>=1&&+v<=15&&Number.isInteger(+v)?+v:null}


function refreshMenu(){
 html('extras',[
  ...(n===4&&Object.hasOwn(lab.files,'ansible.cfg')?[[icon(Settings2,16),'Опыт с ansible.cfg','config']]:[]),
  [ScrollIcon(),'План изменений','plan'],
  [icon(Settings2,16),'Параметры запуска'+(Object.keys(params).length?' • '+Object.keys(params).length:''),'params']
 ].map(([svg,text,id])=>`<button id="opt-${id}">${svg}${text}</button>`).join(''))
 if(n===4)click('opt-config',()=>start('config'))
 click('opt-plan',()=>start('plan'))
 click('opt-params',()=>{
  modal('Параметры запуска','<p>По одной переменной на строку. Параметры действуют для запуска и плана до смены урока. У проверки свои входные данные.</p><textarea id="vars" spellcheck="false" rows="6" placeholder="release=v2&#10;app_port=9000"></textarea><button class="primary" id="setVars">Применить</button>')
  $('vars').value=Object.entries(params).map(([k,v])=>k+'='+v).join('\n')
  click('setVars',()=>{
   const entries=$('vars').value.split('\n').filter(l=>l.trim()).map(line=>line.trim().match(/^([a-zA-Z_]\w*)=(.*)$/))
   if(entries.length>16||entries.some(e=>!e||e[2].length>1000)){ $('vars').setCustomValidity('До 16 строк в формате имя=значение');$('vars').reportValidity();return }
   delete lab.observations
   params=Object.fromEntries(entries.map(e=>e.slice(1)))
   close();refreshMenu()
   notice(entries.length?'Параметры применены':'Параметры очищены')
  })
 })
 $('extra').classList.toggle('configured',!!Object.keys(params).length)
}
function ScrollIcon(){return icon(ListChecks,16)}
function displayConsole(mode){
 consoleMode=mode
 $('ide').classList.remove('collapsed')
 html('collapse',icon(ChevronDown,17))
 $('terminalTab').classList.toggle('on',!mode)
 $('artifactsTab').classList.toggle('on',!!mode)
 $('artifacts').hidden=!mode
 $('output').hidden=$('result').hidden=!!mode
 if(mode){
  html('artifacts',Object.entries(lab.outputs).map(([f,v])=>`<h4>${esc(f)}</h4>${codebox(v)}`).join('')||
    (n<10?'Файлы появятся здесь после записи в каталог упражнения. В первом уроке вывод идёт только в терминал.':'Запусти плейбук. Здесь появятся файлы упражнения с узлов blue и green.'))
  enhance($('artifacts'))
 }
}
function paintOutput(){
 const colors=line=>/^(ok:|✓|.*SUCCESS|\+LOG=)|Лаборатория запущена/.test(line)?'green':/failed|fatal:|ERROR|^✗|^-LOG=/.test(line)&&!line.includes('failed=0')?'red':line.startsWith('changed:')?'yellow':/^(PLAY|TASK)/.test(line)?'sky':''
 html('output',lastOutput?lastOutput.split('\n').map(l=>`<span class="${colors(l)}">${esc(l)}</span>`).join('\n'):
 `<div class="prompt"><span>❯</span> ${busy?'Выполняется…':'Готов к запуску'} <b></b></div>`)
 html('result',finalMessage)
 if($('continue'))click('continue',nextLesson)
 if(!consoleMode)$('console').scrollTop=$('console').scrollHeight
}
function buttons(){
 html('run',busy?icon(Square,15)+'Остановить':icon(Play,16)+'Запустить')
 html('check',icon(CircleCheck,17)+'Проверить')
 $('run').classList.toggle('stop',busy)
 $('probeConfig').disabled=$('solution').disabled=$('submit').disabled=$('check').disabled=$('reset').disabled=$('extra').disabled=busy
 $('run').disabled=busy&&!job
 $('editor').inert=busy
}
const labels={run:'Запуск',config:'Опыт с ansible.cfg',demo:'Эталон',check:'Проверка',plan:'План изменений',up:'Запуск серверов',down:'Удаление серверов'}
async function sync(){
 const current=lab
 const [state,references]=await Promise.all([
  api('state'),
  n>=10&&lab?.references['.state/hosts.yml']?api('references',{lesson:num(n)}):null
 ])
 progress=state.passed;hosts=state.hosts;completed=state.completed
 renderNav()
 if(references&&lab===current){
  const previous=lab.references
  if(previous['.state/hosts.yml']?.text!==references['.state/hosts.yml']?.text)delete lab.observations
  lab.references=references
  for(const name of Object.keys(previous)){
   if(previous[name].text!==references[name]?.text)delete states[name]
  }
  if(Object.keys(previous).join()!==Object.keys(references).join()){
   editorFiles.setFiles(num(n),Object.keys(lab.files),references)
  }
  if(previous[file]&&!references[file])switchFile('main.yml')
  else if(previous[file]&&previous[file].text!==references[file].text)switchFile(file,true)
  else{
   editorContext(file,lab,n)
   editorFiles.activate(file)
  }
 }
 return state.running
}
async function start(action,existing=null){
 if(busy||loading||!lab)return
 if(n>=10&&!['up','down'].includes(action)&&!Object.keys(hosts).length){showEnv();return}
 selectionHelp.dismiss(editor)
 delete lab.observations
 busy=true;buttons()
 displayConsole(0)
 lastOutput='';finalMessage='';paintOutput()
 try{
  await save()
  job=existing||await api('start',{action,lesson:num(n),revision:lab.revision,params:['run','plan'].includes(action)?params:{}})
  buttons()
  const cmd='./lab '+action+(['up','down'].includes(action)?'':' '+n)+(['run','plan'].includes(action)?Object.entries(params).map(([k,v])=>` -e ${k}=${v}`).join(''):'')
  do{
   lastOutput=`❯ ${cmd}\n${job.output}`
   paintOutput()
   if(job.code!==null)break
   await new Promise(resolve=>setTimeout(resolve,240))
   job=await api('job',{id:job.id})
  }while(true)
  const success=job.code===0
  finalMessage=`<div class="finish ${success?'green':'red'}">${icon(success?CircleCheck:CircleAlert,16)}${success?(action==='check'?'Урок пройден':labels[action]+' • готово'):(job.code<0?'Остановлено':'Проверь вывод выше')}${success&&action==='check'?'<button id="continue">Дальше →</button>':''}</div>`
  await sync()
  if(success&&action==='run'&&!existing)lab.observations=job.observations
  lab.outputs=await api('outputs',{lesson:num(n)})
  if(consoleMode)displayConsole(consoleMode)
  if(success&&action==='check'&&progress.length===15)handinDialog()
 }catch(err){
  lastOutput+='\n✗ '+err.message
  report(err)
 }finally{
  job=null;busy=false;buttons();paintOutput()
  if(dirty())save().catch(report)
 }
}
function nextLesson(){
 if(n<15)return go(n+1)
 return showSubmission()
}
async function showSubmission(){
 if(busy||loading||!lab)return
 document.body.classList.remove('drawer')
 await save()
 if(await sync()){notice('Сначала дождись завершения запуска.');return}
 handinDialog()
}
function handinDialog(){
 const missing=course.map(([label],i)=>({label,id:num(i+1)})).filter(item=>!progress.includes(item.id))
 const done=missing.length===0
 const date=done?new Date(completed*1000).toLocaleDateString('ru-RU',{year:'numeric',month:'long',day:'numeric'}):''
 const rows=course.map(([label],i)=>{
  const id=num(i+1),ok=progress.includes(id)
  return `<div class="scoreRow ${ok?'ok':''}">${icon(ok?CircleCheck:Clock3,15)}<span>${id}</span>${esc(label)}</div>`
 })
 modal('AnsibleLab · Итоги курса',`<div class="score ${done?'complete':''}">
  <div class="scoreTop"><div><strong>${done?'Курс пройден':'Курс в процессе'}</strong>
  <div>${done?'Все задания зачтены · '+date:'Для зачёта выполни все 15 заданий'}</div></div>
  <b>${progress.length}<small> / 15</small></b></div>
  ${done?`<div class="student">
   <label>Имя и фамилия<input id="studentName" autocomplete="off" maxlength="45" placeholder="Введи имя и фамилию"></label>
   <label>Группа<input id="studentGroup" autocomplete="off" maxlength="18" placeholder="Номер группы"></label>
  </div>`:''}
  <div class="scoreGrid"><div><b>Локальная практика</b>${rows.slice(0,9).join('')}</div>
  <div><b>Серверы Linux</b>${rows.slice(9).join('')}</div></div>
  ${done?`<div class="scoreFoot">Впиши имя и группу и сделай скриншот этого окна для сдачи.</div>`:
  `<button class="primary" id="missing">К уроку ${missing[0].id} ${icon(ArrowRight,16)}</button>`}
 </div>`)
 if(done){
  for(const key of ['studentName','studentGroup']){
   const input=$(key)
   input.value=sessionStorage.getItem(key)||''
   input.oninput=()=>sessionStorage.setItem(key,input.value)
  }
 }else click('missing',()=>{close();go(+missing[0].id)})
}
async function showEnv(){
 await sync()
 const on=!!Object.keys(hosts).length
 modal('Среда выполнения',`<h3>${icon(Monitor)} Этот компьютер · localhost</h3>
 <p>Уроки 1–9 выполняются на этом компьютере с правами твоего пользователя. Используй пути внутри <code>lab_dir</code> и запускай только знакомый код.</p>
 <h3>${icon(Server)} Linux · Docker</h3>
 <p>Для уроков 10–15 нужны Docker и два контейнера. ${on?'Оба SSH-порта доступны. Nginx начнёт отвечать после выполнения урока 13 или 15.':'Запусти Docker перед созданием стенда.'}</p>
 ${Object.entries(hosts).map(([node,port])=>`<p><a target="_blank" rel="noopener" class="endpoint" data-url="http://127.0.0.1:${port}${n===13?'/status':'/'}">${node} · 127.0.0.1:${port} ${icon(ExternalLink,14)}</a></p>${codebox('./lab ssh '+node)}`).join('')}
 <button id="toggleHosts" class="${on?'secondary':'primary'}" ${busy?'disabled':''}>${on?'Удалить стенд':'Поднять стенд'}</button>`)
 document.querySelectorAll('.endpoint').forEach(el=>el.href=el.dataset.url)
 click('toggleHosts',()=>{
  if(on){modal('Удалить учебные серверы?', '<p>Файлы внутри blue и green будут удалены. Код уроков и прогресс на компьютере сохранятся.</p><button class="primary" id="confirmDown">Удалить контейнеры</button>')
   click('confirmDown',()=>{close();start('down')})
  }else{close();start('up')}
 })
}
function theme(dark){
 document.body.classList.toggle('dark',dark);html('theme',icon(dark?Sun:Moon,19))
 localStorage.dark=dark?'1':'0'
}
theme(localStorage.dark==='1')
const icons={menu:PanelLeft,right:ChevronRight,previous:ChevronLeft,reset:RotateCcw,expand:Maximize2,extra:Ellipsis,clear:Trash2,collapse:ChevronDown,close:X}
for(const [id,svg] of Object.entries(icons))html(id,icon(svg,id==='right'?15:18))
html('terminalTab',icon(SquareTerminal,16)+'Терминал')
html('artifactsTab',icon(FolderOpen,16)+'Файлы')
html('probeConfig',icon(Settings2,16)+'Опыт с ansible.cfg')
click('probeConfig',()=>start('config'))
$('guide').setAttribute('aria-label','Справочник')
html('guide',icon(BookOpen,17)+'<span>Справочник</span>')
buttons()
click('theme',()=>theme(!document.body.classList.contains('dark')))
click('menu',()=>document.body.classList.toggle(innerWidth<=1100?'drawer':'folded'))
click('shade',()=>document.body.classList.remove('drawer'))
click('guide',async()=>modal('Справочник Ansible',md.render((await api('guide')).text.split('\n').slice(4).join('\n'))))
html('submit',icon(CheckCheck,18)+'Итоги курса')
click('submit',showSubmission)
click('env',showEnv)
click('close',close)
click('previous',()=>go(n-1))
click('next',nextLesson)
click('run',()=>busy&&job?api('stop',{id:job.id}):start('run'))
click('check',()=>start('check'))
html('solution',icon(Code2,16)+'Решение')
click('solution',showAnswer)
click('saved',async()=>{await save();notice('Файлы сохранены в work/'+num(n))})
click('extra',()=>{$('extras').hidden=!$('extras').hidden})
click('terminalTab',()=>displayConsole(0))
click('artifactsTab',()=>displayConsole(1))
click('clear',()=>{lastOutput=finalMessage='';displayConsole(0);paintOutput()})
click('expand',()=>{const full=document.body.classList.toggle('full');html('expand',icon(full?Minimize2:Maximize2,18))})
click('collapse',()=>{const collapsed=$('ide').classList.toggle('collapsed');html('collapse',icon(collapsed?ChevronUp:ChevronDown,17))})
click('reset',()=>{
 if(!Object.hasOwn(lab.files,file))return
 modal('Вернуть заготовку?',`<p>Изменения в файле <code>${esc(file)}</code> будут заменены исходным кодом урока. Остальные файлы останутся прежними.</p><button class="primary" id="restore">Восстановить файл</button>`)
 click('restore',async()=>{
  close()
  editor.dispatch({changes:{from:0,to:editor.state.doc.length,insert:lab.original[file]}})
  await save();notice('Файл восстановлен. Отменить можно через ⌘Z.')
 })
})
document.addEventListener('click',event=>{if(!event.target.closest('#extra'))$('extras').hidden=true})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(selectionHelp.dismiss(editor)||editorFiles.dismiss())return
  $('extras').hidden=true
  if(!$('modal').open){
   document.body.classList.remove('drawer')
   if(document.body.classList.contains('full'))$('expand').click()
  }
 }
 if((e.metaKey||e.ctrlKey)&&e.key==='s'){e.preventDefault();save().catch(report)}
})
for(const id of ['handle','grip']){
 const h=$(id)
 h.onpointerdown=e=>{
  h.setPointerCapture(e.pointerId)
  const bounds=$(id==='handle'?'handle':'console').getBoundingClientRect()
  const rect=h.parentNode.getBoundingClientRect()
  h.onpointermove=me=>{
   if(id==='handle')document.documentElement.style.setProperty('--reading',Math.max(33,Math.min(62,100*(me.clientX-rect.x)/rect.width))+'%')
   else $('ide').style.setProperty('--console',Math.min(60,Math.max(12,(bounds.bottom-me.clientY-45)/rect.height*100))+'%')
  }
  h.onlostpointercapture=()=>h.onpointermove=null
 }
}
async function init(){
 const running=await sync()
 await go(validIndex(running?.lesson)||validIndex(location.hash.slice(1))||validIndex(localStorage.lastLesson)||1,true)
 if(running)start(running.action,running)
 docs.fromURL()
}
init().catch(report)
