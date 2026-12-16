import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'
import {setTimeout as delay} from 'node:timers/promises'

const read=f=>readFileSync(f,'utf8')
const dom=new JSDOM(read('index.html'),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://unit.invalid/#show/10/2'})
const w=dom.window,d=w.document,$=id=>d.getElementById(id)
w.Range.prototype.getClientRects=()=>[]
w.Range.prototype.getBoundingClientRect=()=>new w.DOMRect()
w.scrollTo=()=>{}
const press=(key,code)=>d.dispatchEvent(new w.KeyboardEvent('keydown',{key,code,bubbles:true,cancelable:true}))
const topic=i=>d.querySelector('[data-topic="'+i+'"]')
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
 return {ok:true,json:async()=>({text:read('../lessons/'+lesson+'.md'),files,original:files,answer:null,revision:'a',outputs:{}})}
}
try{
 w.eval(read('dist/app.js'))
 await delay(50)
 assert.ok(shown())
 assert.equal(counter(),'29 / 45')
 assert.equal($('docNotes').hidden,true)
 assert.equal($('docAnswer').hidden,true)
 press('n','KeyN')
 assert.equal($('docNotes').hidden,false)
 press('Escape')
 assert.ok(!shown())
 assert.equal(w.location.hash,'#docs/10/2')
 assert.equal(d.querySelectorAll('#docTopics button').length,15)
 assert.equal(d.querySelectorAll('#docSteps button').length,3)
 topic(1).click()
 assert.equal(counter(),'01 / 45')
 assert.ok($('docPrev').disabled)
 $('docPresent').click()
 const seen=new Set()
 for(let i=0;i<45;i++){
  const n=Math.floor(i/3)+1
  assert.ok(shown())
  assert.equal(w.location.hash,'#show/'+String(n).padStart(2,'0')+'/'+(i%3+1))
  assert.equal(counter(),String(i+1).padStart(2,'0')+' / 45')
  assert.equal(topic(n).getAttribute('aria-current'),'page')
  assert.equal(step(i%3).getAttribute('aria-current'),'step')
  seen.add($('slideTitle').textContent)
  assert.ok(d.querySelector('.d-visual').textContent.length>12)
  assert.ok($('docNotes').textContent.length>110)
  assert.ok($('docNotes').hidden)
  assert.ok($('docAnswer').hidden)
  $('docReveal').click()
  assert.ok(!$('docAnswer').hidden&&$('docAnswer').textContent.length>18)
  press('a','KeyA')
  assert.ok($('docAnswer').hidden)
  press('ArrowRight')
 }
 assert.equal(seen.size,45)
 assert.ok($('docNext').disabled)
 press('ArrowLeft')
 assert.equal(counter(),'44 / 45')
 press('Home')
 assert.equal(counter(),'01 / 45')
 press('End')
 assert.equal(counter(),'45 / 45')
 $('docMenu').click()
 press('Escape')
 assert.ok(shown())
 press('Escape')
 topic(5).click()
 step(2).click()
 assert.equal(counter(),'15 / 45')
 assert.deepEqual(requests,['/api/state','/api/lesson'])
 $('docPractice').click()
 await delay(20)
 assert.equal(w.location.hash,'#05')
 assert.equal($('docs').hidden,true)
 assert.equal($('num').textContent,'Урок 05')
 assert.equal(d.querySelector('main').inert,false)
 const editor=$('editor').textContent
 $('openDocs').click()
 assert.equal(w.location.hash,'#docs/05/3')
 $('docPresent').click()
 $('docPractice').click()
 $('openDocs').click()
 assert.equal(w.location.hash,'#show/05/3')
 assert.ok(shown()&&$('docNotes').hidden)
 $('docClose').click()
 assert.equal($('docs').hidden,true)
 assert.equal($('editor').textContent,editor)
 assert.equal($('count').textContent,'1 / 15')
 assert.deepEqual(requests,['/api/state','/api/lesson','/api/lesson'])
 assert.deepEqual(errors,[])
 assert.equal($('toast').hidden,true,$('toast').textContent)
 console.log('45 lecture slides, deep link, presenter mode, answers, notes, navigation and practice round trip OK')
}finally{w.close()}
