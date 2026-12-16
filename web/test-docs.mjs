import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'
import {setTimeout as delay} from 'node:timers/promises'

const read=f=>readFileSync(f,'utf8')
const dom=new JSDOM(read('index.html'),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://unit.invalid/#show/10/2'})
const w=dom.window,d=w.document,$=id=>d.getElementById(id)
w.Range.prototype.getClientRects=()=>[]
w.Range.prototype.getBoundingClientRect=()=>new w.DOMRect()
w.HTMLDialogElement.prototype.showModal ??= function(){this.open=true}
w.HTMLDialogElement.prototype.close ??= function(){this.open=false}
w.scrollTo=()=>{}
const press=(key,code)=>d.dispatchEvent(new w.KeyboardEvent('keydown',{key,code,bubbles:true,cancelable:true}))
const topic=i=>d.querySelector('[data-topic="'+String(i).padStart(2,'0')+'"]')
const step=i=>d.querySelector('[data-step="'+i+'"]')
const counter=()=>$('docCounter').textContent
const shown=()=>$('docs').classList.contains('presenting')
const requests=[]
const errors=[]
w.addEventListener('error',e=>errors.push(e.message))
w.fetch=async(path,{body})=>{
 requests.push(path)
 const {lesson}=JSON.parse(body)
 if(path==='/api/state')return {ok:true,json:async()=>({hosts:{},passed:['01']})}
 assert.equal(path,'/api/lesson')
 const files={'main.yml':read('../starters/'+lesson+'/main.yml')}
 return {ok:true,json:async()=>({text:read('../lessons/'+lesson+'.md'),files,original:files,hasSolution:true,revision:'a',outputs:{}})}
}
const all=selector=>Array.from(d.querySelectorAll(selector))
const text=id=>$(id).textContent
const num=n=>String(n).padStart(2,'0')
const route=()=>w.location.hash
const choose=selector=>d.querySelector(selector).click()
const ids=['start','install','project','config','inventory','adhoc','yaml','01','02','check','03','04','05','06','07','08','09','galaxy','keys','ssh','10','11','priority','12','vault','secrets','13','14','environments','15','home']
const seen=new Map()
const kinds={walk:0,scene:0,fix:0,site:0,preview:0,model:0,progress:0}

function checkFrames(){
 const scene=!!d.querySelector('.v-picture')
 kinds[scene?'scene':'walk']++
 const buttons=all('[data-frame]')
 assert.ok(buttons.length>=2,route())
 const frames=new Set(),highlighted=new Set()
 const lines=all('[data-line]')
 assert.equal($('vPrev').disabled,true)
 for(let i=0;i<buttons.length;i++){
  if(i)press('ArrowDown')
  assert.equal(buttons[i].getAttribute('aria-pressed'),'true',route())
  assert.equal($('vNext').disabled,i===buttons.length-1)
  assert.ok(text('vLabel')&&text('vExplain').length>10,route())
  if(scene){
   const svg=d.querySelector('.v-picture svg[role="img"]')
   assert.ok(svg?.getAttribute('aria-label'),route())
   frames.add(svg.outerHTML)
  }else{
   const marked=all('.v-line.marked').map(el=>el.dataset.line)
   assert.ok(marked.length,route())
   for(const line of marked){
    assert.ok(!highlighted.has(line),route())
    highlighted.add(line)
   }
   frames.add(marked.join(','))
  }
 }
 assert.equal(frames.size,buttons.length,route())
 press('ArrowUp')
 assert.equal(buttons.at(-2).getAttribute('aria-pressed'),'true')
 buttons[0].click()
 assert.ok($('vPrev').disabled)
 if(!scene){
  assert.deepEqual([...highlighted],lines.map(el=>el.dataset.line),route())
  lines.at(-1).click()
  assert.ok($('vNext').disabled)
 }
}

function checkWidget(){
 if($('vNext'))checkFrames()
 if(d.querySelector('.v-fix')){
  kinds.fix++
  assert.notEqual(d.querySelector('.v-wrong pre').textContent,d.querySelector('.v-right pre').textContent)
  assert.ok(d.querySelector('.v-outcome').textContent.trim().length>0)
 }
 if($('vPublish')){
  kinds.site++
  assert.match(text('v-blue'),/204/)
  $('vPublish').click()
  assert.match(text('v-blue'),/305/)
  assert.match(text('v-green'),/204/)
  $('vPublish').click()
  assert.equal(text('v-blue'),text('v-green'))
  $('vReset').click()
  assert.match(text('v-blue'),/204/)
 }
 if($('vOutput')){
  kinds.preview++
  choose('[data-room="305"]')
  assert.match(text('vSource'),/{{ room }}/)
  assert.equal(text('vOutput'),'Кабинет 305')
  choose('[data-syntax="number"]')
  assert.equal(text('vOutput'),'Кабинет 204')
  choose('[data-syntax="word"]')
  assert.equal(text('vOutput'),'Кабинет room')
  $('vReset').click()
  assert.equal(text('vOutput'),'Кабинет 204')
 }
 if($('vPlan')){
  kinds.model++
  assert.equal(text('vDisk'),'v1')
  $('vPlan').click()
  assert.match(text('vStatus'),/changed=1/)
  assert.equal(text('vDisk'),'v1')
  $('vApply').click()
  assert.equal(text('vDisk'),'v2')
  $('vApply').click()
  assert.match(text('vStatus'),/changed=0/)
  choose('[data-version="v1"]')
  assert.equal(text('vTarget'),'v1')
  assert.equal(text('vDisk'),'v2')
  $('vReset').click()
  assert.equal(text('vDisk'),'v1')
 }
 if(d.querySelector('.v-grid')){
  kinds.progress++
  const buttons=all('.v-grid [data-lesson]')
  assert.deepEqual(buttons.map(b=>+b.dataset.lesson),Array.from({length:15},(_,i)=>i+1))
  assert.equal(all('.v-grid .v-done').length,1)
  assert.ok(buttons[0].classList.contains('v-done'))
  assert.match(text('docPractice'),/К практике 02/)
 }
}

try{
 w.eval(read('dist/app.js'))
 await delay(50)
 assert.ok(shown())
 assert.equal(counter(),'95 / 144')
 assert.equal($('docNotes').hidden,false)
 assert.equal($('docAnswer').hidden,true)
 press('n','KeyN')
 assert.equal($('docNotes').hidden,true)
 press('n','KeyN')
 assert.equal($('docNotes').hidden,false)
 press('Escape')
 assert.ok(!shown())
 assert.equal(route(),'#docs/10/2')
 assert.deepEqual(all('#docTopics button').map(b=>b.dataset.topic),ids)
 topic('start').click()
 assert.equal(counter(),'01 / 144')
 assert.ok($('docPrev').disabled)
 $('docPresent').click()
 for(let i=1;i<=144;i++){
  const hash=route()
  assert.ok(shown())
  assert.match(hash,/^#show\/[a-z0-9]+\/[1-6]$/)
  const [,id,key]=hash.split('/')
  assert.equal(counter(),num(i)+' / 144')
  assert.equal(topic(id).getAttribute('aria-current'),'page',hash)
  assert.equal(step(key).getAttribute('aria-current'),'step',hash)
  if(hash==='#show/01/4'||hash==='#show/02/4'){
   const filename=id==='01'?'screen.yml':'notice.yml'
   assert.equal(all('.v-line').map(line=>line.textContent).join('\n'),read('../examples/intro/'+filename).trimEnd())
  }
  if(hash==='#show/01/3')assert.match(d.querySelector('.d-caption').textContent,/examples\/intro/)
  assert.ok(!seen.has(hash),hash)
  seen.set(hash,text('slideTitle'))
  assert.ok(d.querySelector('.d-visual').textContent.length>12,hash)
  assert.ok(text('docNotes').length>110,hash)
  assert.ok(!$('docNotes').hidden)
  assert.ok($('docPage').contains($('docNotes')))
  assert.doesNotMatch(text('docPage'),/преподавател|попроси|покажи группе|спроси студент|предложи группе/i)
  assert.match(text('docNotes'),/Пояснение/)
  assert.match(text('docPractice'),/К практике (0[1-9]|1[0-5])$/)
  assert.ok($('docAnswer').hidden)
  $('docReveal').click()
  assert.ok(!$('docAnswer').hidden&&text('docAnswer').length>18)
  press('a','KeyA')
  assert.ok($('docAnswer').hidden)
  checkWidget()
  assert.equal(route(),hash)
  press('ArrowRight')
 }
 assert.equal(new Set(seen.values()).size,144)
 assert.deepEqual(kinds,{walk:20,scene:6,fix:19,site:1,preview:1,model:1,progress:1})
 for(const id of ids)for(let k=1;k<=(/^\d+$/.test(id)?5:3);k++)assert.ok(seen.has('#show/'+id+'/'+k))
 assert.ok($('docNext').disabled)
 press('ArrowLeft')
 assert.equal(counter(),'143 / 144')
 press('Home')
 assert.equal(counter(),'01 / 144')
 press('End')
 assert.equal(counter(),'144 / 144')
 $('docMenu').click()
 press('Escape')
 assert.ok(shown())
 press('Escape')
 topic(5).click()
 step(3).click()
 assert.equal(route(),'#docs/05/3')
 assert.deepEqual(requests,['/api/state','/api/lesson'])
 $('docPractice').click()
 await delay(20)
 assert.equal(route(),'#05')
 assert.equal($('docs').hidden,true)
 assert.equal(text('num'),'Урок 05')
 assert.equal(d.querySelector('main').inert,false)
 const editor=text('editor')
 $('openDocs').click()
 assert.equal(route(),'#docs/05/3')
 $('docPresent').click()
 $('docPractice').click()
 $('openDocs').click()
 assert.equal(route(),'#show/05/3')
 assert.ok(shown()&&!$('docNotes').hidden)
 $('docClose').click()
 for(const [id,key] of [['docExample',4],['docMistake',5]]){
  $(id).click()
  assert.equal(route(),'#docs/05/'+key)
  assert.equal(text('slideTitle'),seen.get('#show/05/'+key))
  $('docClose').click()
 }
 assert.equal($('docs').hidden,true)
 assert.equal(text('editor'),editor)
 assert.equal(text('count'),'1 / 15')
 assert.deepEqual(requests,['/api/state','/api/lesson','/api/lesson'])
 $('openDocs').click()
 topic('priority').click()
 step(2).click()
 $('docPresent').click()
 $('docPractice').click()
 await delay(25)
 assert.equal(text('num'),'Урок 11')
 $('openDocs').click()
 assert.equal(route(),'#show/priority/2')
 assert.ok(shown()&&!$('docNotes').hidden)
 press('Escape')
 $('docClass').click()
 assert.equal(route(),'#class/1')
 assert.ok(shown())
 const blocks=all('#docTopics h3')
 assert.equal(blocks.length,6)
 assert.equal(blocks.reduce((sum,h)=>sum+Number(h.textContent.match(/(\d+) мин/)[1]),0),90)
 assert.equal(all('#docTopics [data-pos]').length,45)
 const lectureTitles=new Set()
 const covered=new Set()
 const requestCount=requests.length
 for(let i=1;i<=45;i++){
  assert.equal(route(),'#class/'+i)
  assert.equal(counter(),num(i)+' / 45')
  assert.equal(d.querySelector('#docTopics [aria-current=page]').dataset.pos,String(i-1))
  assert.match(text('docTopic'),/Блок [1-6] \/ 6/)
  const title=text('slideTitle')
  lectureTitles.add(title)
  covered.add([...seen].find(([,name])=>name===title)[0].split('/')[1])
  assert.ok($('docDeep'))
  if(i===13){
   press('g','KeyG')
   assert.ok($('docDictionary').open)
   assert.equal(all('#termList dt').length,40)
   assert.match(d.querySelector('#termList dl').textContent,/Плейбук/)
   $('termSearch').value='JINJA2'
   $('termSearch').dispatchEvent(new w.Event('input'))
   assert.match(text('termList'),/Jinja2/)
   assert.ok(all('#termList dt').length<40)
   press('ArrowRight')
   press('a','KeyA')
   assert.ok($('docAnswer').hidden)
   press('Escape')
   assert.ok(!$('docDictionary').open&&shown())
   assert.equal(route(),'#class/13')
   $('docDeep').click()
   assert.equal(route(),'#show/01/4')
   assert.equal(text('slideTitle'),title)
   step(5).click()
   assert.equal(route(),'#show/01/5')
   $('docClass').click()
   assert.equal(route(),'#class/13')
   assert.equal(text('slideTitle'),title)
  }
  press('ArrowRight')
 }
 assert.equal(lectureTitles.size,45)
 assert.deepEqual(covered,new Set(ids))
 for(const title of lectureTitles)assert.ok([...seen.values()].includes(title),title)
 assert.equal(requests.length,requestCount)
 assert.equal(all('.v-grid button').length,15)
 assert.ok($('docNext').disabled)
 $('docPractice').click()
 await delay(20)
 assert.equal(route(),'#02')
 $('openDocs').click()
 assert.equal(route(),'#class/45')
 choose('[data-lesson="5"]')
 await delay(20)
 assert.equal(route(),'#05')
 $('openDocs').click()
 assert.equal(route(),'#class/45')
 press('Escape')
 assert.equal(route(),'#plan/45')
 press('Home')
 $('docPresent').click()
 assert.equal(route(),'#class/1')
 assert.equal(text('count'),'1 / 15')
 assert.deepEqual(errors,[])
 assert.equal($('toast').hidden,true,text('toast'))
 console.log('144 slides, interactive visuals, 45-slide class, deep links, practice and handoff OK')
}finally{w.close()}
