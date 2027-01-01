import {prepare} from './src/preparation.js'
import {guideMarkdown} from './src/guide.js'
import {references} from './test-references.mjs'
// Offline component test. Uses local files with an in-memory data source only.
import {full} from './src/deck.js'
import {JSDOM} from 'jsdom'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'

const read=f=>readFileSync(f,'utf8')
const dom=new JSDOM(read('index.html'),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://unit.invalid/'})
const w=dom.window, d=w.document, $=id=>d.getElementById(id)
w.Range.prototype.getClientRects=()=>[]
w.Range.prototype.getBoundingClientRect=()=>new w.DOMRect()
w.scrollTo=()=>{}
w.HTMLDialogElement.prototype.showModal ??= function(){this.open=true}
w.HTMLDialogElement.prototype.close ??= function(){this.open=false}
let passed=[], runs=0
const solutions=[]
function files(root,id){
 const dir='../'+root+'/'+id+'/'
 return Object.fromEntries(readdirSync(dir,{recursive:true}).sort().filter(f=>/\.(j2|yml|cfg)$/.test(f)).map(f=>[f,read(dir+f)]))
}
let online=false
w.fetch=async (path,options)=>{
 const req=JSON.parse(options.body),id=req.lesson
 let result
 switch(path){
 case '/api/state':result={hosts:online?{blue:51002,green:51004}:{},passed,completed:passed.length===15?1780000000:null};break
 case '/api/lesson':result={text:read('../lessons/'+id+'.md'),references:references(id,online),files:files('starters',id),original:files('starters',id),hasSolution:true,revision:'a',outputs:{}};break
 case '/api/references':result=references(id,online);break
 case '/api/solution':solutions.push(id);result=files('solutions',id);break
 case '/api/guide':result={text:read('../GUIDE.md')};break
 case '/api/start':
  if(['up','down'].includes(req.action)){
   online=req.action==='up'
   result={id:'stand',action:req.action,lesson:id,output:'',code:0}
   break
  }
  if(req.action==='config'){
   assert.equal(id,'04')
   result={id:'cfg',action:'config',lesson:id,output:'forks = 5    always = False\nchanged=1',code:0}
   break
  }
  runs++
  result={id:'job',action:req.action,lesson:id,output:'ok: [localhost]',code:0}
  if(req.action==='check')passed=[id]
  break
 case '/api/outputs':result={};break
 default:throw Error(path)
 }
 return {ok:true,json:async()=>result}
}
try {
 w.eval(read('dist/app.js'))
 await delay(50)
 assert.equal($('toast').hidden,true,$('toast').textContent)
 assert.equal(d.querySelectorAll('button.lesson').length,15)
 assert.equal($('title').textContent,'Первый плейбук')
 assert.match($('editor').textContent,/Здесь будет имя узла/)
 $('run').click()
 await delay(15)
 assert.match($('output').textContent,/ok: /)
 $('check').click()
 await delay(15)
 assert.equal(runs,2)
 assert.equal($('count').textContent,'1 / 15')
 for(let i=0;i<15;i++){
  d.querySelectorAll('button.lesson')[i].click()
  await delay(10)
  assert.equal($('num').textContent,'Урок '+String(i+1).padStart(2,'0'))
  const lesson=prepare(i+1)
  assert.ok(read('../lessons/'+String(i+1).padStart(2,'0')+'.md').includes(guideMarkdown(lesson)))
  assert.equal($('guideNav').children.length,4)
  assert.equal(d.querySelectorAll('.guide-section').length,4)
  assert.equal(d.querySelectorAll('.guide-section:first-of-type dt').length,3)
  assert.equal(d.querySelector('.guide-transfer').textContent,lesson.transfer)
  assert.ok($('reading').textContent.includes(lesson.check))
  assert.ok($('reading').textContent.includes(lesson.out))
  assert.ok(d.querySelector('.guide-code span'))
  assert.ok(!$('solution').hidden)
  const choices=d.querySelectorAll('[data-guess]')
  assert.equal(choices.length,2)
  assert.notEqual(lesson.choices[0],lesson.choices[1])
  choices[1-lesson.correct].click()
  assert.equal($('guessResult').textContent,'Проверь ещё раз. '+lesson.why)
  choices[lesson.correct].click()
  assert.equal($('guessResult').textContent,'Верно. '+lesson.why)
  assert.equal(solutions.length,i)
  assert.ok(d.querySelector('[data-work]'))
  const steps=d.querySelectorAll('.steps > li').length
  assert.ok(steps>=3&&steps<=5)
  assert.deepEqual(Array.from(d.querySelectorAll('#reading .guide-section:nth-of-type(3) > h2:not(:first-child), #reading .guide-section:nth-of-type(4) > h2'),h=>h.textContent),['Входные данные','Что нужно сделать','Ожидаемый результат'])
  assert.ok(d.querySelector('.self-check')&&!$('answer'))
  assert.ok($('docExample')&&$('docMistake')&&$('docSyntax'))
  const id=String(i+1).padStart(2,'0')
  assert.equal(!!$('opt-config'),id==='04')
  assert.equal($('configBar').hidden,id!=='04')
  if(id==='04'){
   assert.equal($('type').textContent,'INI')
   assert.equal($('fileTabs').querySelector('.active').title,'ansible.cfg')
   $('probeConfig').click()
   await delay(20)
   assert.match($('output').textContent,/\.\/lab config 4/)
   assert.match($('output').textContent,/always = False/)
   assert.equal($('count').textContent,'1 / 15')
   $('fileTabs').querySelector('[title="main.yml"]').click()
   assert.ok($('configBar').hidden)
   assert.equal($('type').textContent,'YAML')
  }
  const syntax=full.find(p=>p.id===id&&p.key===7).visual
  const draft=$('editor').textContent
  if(id==='10'){
   $('docSSH').click()
   assert.equal(w.location.hash,'#docs/keys/1')
   $('docClose').click()
   assert.equal(w.location.hash,'#10')
  }
  $('lessonSlides').click()
  assert.equal(w.location.hash,'#docs/'+id+'/1')
  assert.equal($('docTopic').querySelector('span').textContent,'Урок '+id)
  assert.equal($('docTopics').querySelector('[aria-current=page]').dataset.topic,id)
  assert.equal($('docSteps').querySelector('[aria-current=step]').dataset.step,'1')
  if(id==='10'){
   d.querySelector('.ssh-link').click()
   assert.equal(w.location.hash,'#docs/keys/1')
   d.querySelector('.ssh-link').click()
   assert.equal(w.location.hash,'#docs/keys/2')
   assert.match($('docPage').textContent,/ssh-keygen -t ed25519/)
  }
  if(id==='11')assert.ok(d.querySelector('.node-diagram'))
  $('docClose').click()
  assert.equal(w.location.hash,'#'+id)
  assert.equal($('editor').textContent,draft)
  $('docSyntax').click()
  assert.equal(w.location.hash,'#docs/'+id+'/7')
  $('syntaxExample').click()
  assert.equal(d.querySelector('#docPage .syntax-source pre').textContent,syntax.files['example.yml'])
  $('docClose').click()
  assert.equal($('editor').textContent,draft)
  assert.equal(solutions.length,i)
  const refs=references(id)
  const paths=[...Object.keys(files('starters',id)),...Object.keys(refs)]
  assert.ok(!$('filePicker').hidden)
  assert.deepEqual(Array.from($('fileTabs').children,b=>b.title),paths)
  const leaf=name=>$('fileTree').querySelector('[data-file="'+name+'"]')
  const fullName=name=>refs[name]?name:'work/'+id+'/'+name
  assert.deepEqual(Array.from($('fileTree').querySelectorAll('[data-file]'),b=>b.dataset.file).sort(),[...paths].sort())
  for(const entry of $('fileMenu').querySelectorAll('[data-path]')){
   const path=entry.dataset.path
   const tip=$(entry.getAttribute('aria-describedby'))
   assert.equal(tip?.getAttribute('role'),'tooltip',path)
   assert.equal(tip.querySelector('.tree-help-path').textContent,path+(refs[path]?' · Только чтение':''))
   assert.ok(tip.querySelector('strong').textContent.length>4,path)
   assert.ok(tip.querySelector('strong + div').textContent.length>50,path)
   assert.ok(!entry.title,path)
  }
  for(const name of paths){
   const button=leaf(name)
   assert.equal(button.dataset.path,fullName(name))
   assert.equal(button.hasAttribute('aria-description'),!!refs[name])
   const parts=[button.textContent.trim()]
   for(let list=button.closest('ul');list.previousElementSibling;list=list.parentNode.closest('ul')){
    parts.unshift(list.previousElementSibling.textContent.trim())
    assert.equal(list.previousElementSibling.dataset.path,fullName(name).split('/').slice(0,1-parts.length).join('/'))
   }
   assert.equal(parts.join('/'),fullName(name))
  }
  if(paths.length>1){
   $('filePicker').click()
   assert.equal(d.activeElement,leaf($('fileTabs').querySelector('.active').title))
   const press=key=>d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}))
   press('Home')
   const root=d.activeElement
   assert.equal(root.textContent.trim(),'work')
   press('ArrowLeft')
   assert.equal(root.getAttribute('aria-expanded'),'false')
   press('ArrowDown')
   assert.ok(!root.parentNode.contains(d.activeElement))
   press('ArrowUp')
   press('ArrowRight')
   assert.equal(root.getAttribute('aria-expanded'),'true')
   press('ArrowRight')
   assert.equal(d.activeElement.textContent.trim(),id)
   press('ArrowLeft')
   press('ArrowLeft')
   assert.equal(d.activeElement,root)
   press('ArrowRight')
   press('ArrowRight')
   press('End')
   assert.equal(d.activeElement,leaf(paths.at(-1)))
   press('ArrowDown')
   assert.equal(d.activeElement,root)
   press('ArrowUp')
   d.activeElement.click()
   assert.equal($('fileTabs').querySelector('.active').title,paths.at(-1))
   assert.ok($('fileMenu').hidden)
   assert.equal(d.activeElement,$('filePicker'))
  }
  for(const name of paths){
   Array.from($('fileTabs').children).find(b=>b.title===name).click()
   assert.equal($('fileTabs').querySelector('.active').title,name)
   assert.equal($('fileMenu').querySelector('[aria-current=true]'),leaf(name))
   assert.equal(Array.from($('filePath').querySelectorAll('span'),s=>s.textContent).join('/'),fullName(name))
   const locked=!!refs[name]
   assert.equal($('fileTabs').querySelector('.active').classList.contains('reference'),locked)
   assert.equal($('reset').hidden,locked)
   assert.equal($('saved').hidden,locked)
   assert.equal($('refBar').hidden,!locked)
   assert.equal(d.querySelector('#editor .cm-content').getAttribute('contenteditable'),String(!locked))
   assert.equal($('configBar').hidden,id!=='04'||name!=='ansible.cfg')
   if(locked){
    assert.match($('refMode').textContent,/только чтение/i)
    assert.equal(d.querySelector('#editor .cm-content').getAttribute('aria-readonly'),'true')
    assert.equal($('refDescription').textContent,refs[name].description)
   }
  }
  $('backToWork').click()
  assert.equal($('fileTabs').querySelector('.active').title,Object.keys(files('starters',id)).at(-1))
  $('fileTabs').querySelector('[title="main.yml"]').click()
  assert.ok(!$('openInventory').hidden)
  if(id==='01'){
   d.querySelector('#reading a[href="../inventory.yml"]').click()
   assert.ok(!$('modal').open)
  }else $('openInventory').click()
  assert.equal($('refArgs').textContent,i<9?'-i inventory.yml --limit localhost':'-i .state/hosts.yml --limit web')
  if(id==='10'){
   assert.match($('refMode').textContent,/Пример/)
   assert.doesNotMatch($('editor').textContent,/ansible_port/)
   await $('env').onclick()
   $('toggleHosts').click()
   await delay(15)
   assert.match($('editor').textContent,/ansible_port: 51001/)
   assert.doesNotMatch($('refMode').textContent,/Пример/)
   assert.equal(d.querySelectorAll('#editor .inventory-node').length,3)
   $('refreshInventory').click()
   await delay(15)
   assert.match($('editor').textContent,/ansible_port: 51003/)
   await $('env').onclick()
   $('toggleHosts').click()
   $('confirmDown').click()
   await delay(15)
   assert.match($('refMode').textContent,/Пример/)
   assert.doesNotMatch($('editor').textContent,/ansible_port/)
  }
  $('backToWork').click()
  assert.equal($('fileTabs').querySelector('.active').title,'main.yml')
  $('tabs').children[1].click()
  assert.ok($('readSection').options.length>=4)
  assert.equal($('readSection').options.length,d.querySelectorAll('.read-part').length)
  assert.ok($('reading').textContent.length>500)
  assert.ok(!$('answer')&&!$('opt-answer'))
  const editor=$('editor').textContent
  if(id==='09'){
   const section=Array.from(d.querySelectorAll('.read-part')).find(p=>p.querySelector('.role-flow'))
   assert.ok(section)
   const blocks=Array.from(d.querySelectorAll('.read-part pre code'),el=>el.textContent.trimEnd())
   for(const name of [...Object.keys(syntax.files),'custom.yml']){
    assert.ok(blocks.includes(read('../examples/syntax/09/'+name).trimEnd()),name)
   }
   const buttons=section.querySelectorAll('.role-options button')
   for(const [i,days] of [[0,7],[1,14],[2,30],[1,14],[0,7]]){
    buttons[i].click()
    assert.equal(buttons[i].getAttribute('aria-pressed'),'true')
    assert.equal(section.querySelector('.role-files div:last-child strong').textContent,'KEEP_DAYS='+days)
    assert.ok(section.querySelector('.role-flow pre code').textContent.endsWith('$ cat policy.env\nKEEP_DAYS='+days))
   }
   assert.equal($('editor').textContent,editor)
  }
  const panel=Array.from(d.querySelectorAll('.read-part')).find(p=>p.querySelector('h2').textContent==='Разбор синтаксиса')
  assert.ok(panel,id)
  const rows=Array.from(panel.querySelectorAll('tbody tr'),tr=>Array.from(tr.cells,td=>td.textContent))
  assert.deepEqual(rows,syntax.groups.flatMap(group=>group.rows),id)
  $('tabs').children[2].click()
  assert.equal(solutions.length,i)
  assert.ok(!$('modal').open&&!$('opt-answer'))
  assert.equal($('answer').textContent,'Показать решение')
  assert.ok($('reading').querySelector('p').textContent.length>30)
  assert.ok(!$('reading').querySelector('pre'))
  $('answer').click()
  await delay(10)
  assert.equal(solutions.length,i+1)
  assert.equal(solutions[i],id)
  assert.ok($('modal').open&&$('demo'))
  const expected=files('solutions',id)
  assert.ok(d.querySelector('#modalBody .change [data-jump]'))
  for(const button of d.querySelectorAll('[data-solution]')){
   button.click()
   assert.equal(d.querySelector('[data-panel]:not([hidden])').dataset.panel,button.dataset.solution)
  }
  assert.deepEqual(Array.from(d.querySelectorAll('#modalBody h3'),h=>h.textContent),Object.keys(expected))
  assert.deepEqual(Array.from(d.querySelectorAll('#modalBody pre code'),el=>el.textContent),Object.values(expected))
  $('close').click()
  assert.equal($('editor').textContent,editor)
  assert.equal($('count').textContent,'1 / 15')
  assert.equal(runs,2)
  $('tabs').children[0].click()
  $('tabs').children[2].click()
  assert.ok(!$('modal').open&&$('answer'))
  $('tabs').children[0].click()
 }
 $('submit').click()
 await delay(15)
 assert.ok($('missing')&&!d.querySelector('.complete'))
 assert.equal(d.querySelectorAll('.scoreRow.ok').length,1)
 $('close').click()
 passed=Array.from({length:15},(_,i)=>String(i+1).padStart(2,'0'))
 const last=passed.pop()
 $('submit').click()
 await delay(15)
 assert.equal(d.querySelectorAll('.scoreRow.ok').length,14)
 assert.ok(!d.querySelector('.complete')&&!$('studentName'))
 $('close').click()
 passed.push(last)
 $('submit').click()
 await delay(15)
 assert.ok(d.querySelector('.complete'))
 assert.match($('modalBody').textContent,/Курс пройден/)
 assert.equal(d.querySelectorAll('.scoreRow.ok').length,15)
 assert.ok($('studentName')&&$('studentGroup'))
 $('close').click()
 $('openDocs').click()
 $('docClass').click()
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'End'}))
 assert.equal(d.querySelectorAll('.v-done').length,15)
 assert.equal($('docPractice').textContent,'Итоги курса')
 $('docPractice').click()
 await delay(15)
 assert.ok($('docs').hidden&&$('modal').open&&d.querySelector('.complete'))
 $('close').click()
 $('guide').click()
 await delay(15)
 assert.equal($('toast').hidden,true,$('toast').textContent)
 assert.ok($('modalBody').textContent.includes('Ansible'))
 console.log('15 lessons, file tabs, hints, on-demand solutions, console, progress and guide OK')
} finally {w.close()}
