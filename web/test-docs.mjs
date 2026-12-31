import {full,lessonPlan,chapters,address} from './src/deck.js'
import {terms} from './src/terms.js'
import {practiceLogs} from './src/practice-logs.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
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
 if(lesson==='04')files['ansible.cfg']=read('../starters/04/ansible.cfg')
 return {ok:true,json:async()=>({text:read('../lessons/'+lesson+'.md'),files,original:files,hasSolution:true,revision:'a',outputs:{}})}
}
const all=selector=>Array.from(d.querySelectorAll(selector))
const text=id=>$(id).textContent
const num=n=>String(n).padStart(2,'0')
const route=()=>w.location.hash
const choose=selector=>d.querySelector(selector).click()
const ids=['start','install','project','yaml','config','inventory','adhoc','01','02','check','03','04','05','06','07','08','09','galaxy','keys','ssh','10','11','priority','12','vault','secrets','13','14','environments','15','home']
const seen=new Map()
const kinds={walk:0,scene:0,fix:0,site:0,preview:0,model:0,progress:0,experiment:0}

function checkNodeVars(){
 const choices=all('[data-vars]')
 const files=()=>all('.node-files:last-child pre').map(el=>el.textContent)
 const pair=(region,blue,green)=>[blue,green].map(weight=>'REGION='+region+'\nWEIGHT='+weight)
 const normal=pair('classroom',10,30)
 assert.equal(choices.length,5)
 assert.deepEqual(files(),normal)
 assert.equal(d.querySelector('.node-copy pre').textContent,'REGION={{ region }}\nWEIGHT={{ weight }}')
 for(const [i,name] of ['group_vars/web.yml','host_vars/green.yml'].entries()){
  assert.equal(all('.node-files:first-child pre')[i].textContent,read('../examples/syntax/11/'+name).trimEnd())
 }
 press('ArrowUp')
 assert.deepEqual(files(),pair('classroom',10,10))
 assert.equal(all('.node-files:first-child pre')[1].textContent,'{}')
 for(const [i,expected] of [normal,pair('test',10,30),pair('classroom',50,50)].entries()){
  press('ArrowDown')
  assert.equal(choices[i+1].getAttribute('aria-pressed'),'true')
  assert.deepEqual(files(),expected)
 }
 choices[4].click()
 const [code,output]=all('.node-bash pre').map(el=>el.textContent)
 assert.equal(code,full.find(p=>address(p)==='11/4').visual.text)
 assert.equal(output,'blue\n'+normal[0]+'\ngreen\n'+normal[1])
 assert.equal(execFileSync('bash',[],{input:code,encoding:'utf8'}),output+'\n')
 choices[1].click()
 assert.deepEqual(files(),normal)
 assert.match(text('docNotes'),/host_vars/)
}

function checkSyntax(v){
 assert.equal($('docSyntaxQuick').hidden,true)
 const actual=[]
 const fragment=d.querySelector('#docPage .syntax-fragment pre')
 const next=d.querySelector('#docPage .syntax-pager button:last-child')
 const seenFiles=new Set()
 for(let i=0;i<20;i++){
  assert.ok(!fragment.closest('[hidden]')&&!$('syntaxTable').closest('[hidden]'),route())
  assert.ok(fragment.textContent.trim().length>0,route())
  assert.ok(d.querySelector('#docNotes p').textContent.length>15,route())
  const isExample=d.querySelector('#syntaxTable th').textContent==='В примере'
  assert.ok(d.querySelector('#docPage .syntax-current'),route())
  if(isExample){
   for(const box of all('#docPage .syntax-block:not([hidden])')){
    const name=box.querySelector('.d-caption span').textContent
    if(!v.files?.[name])continue
    assert.equal(box.querySelector('pre').textContent,v.files[name],route()+' '+name)
    seenFiles.add(name)
   }
  }
  if(v.id==='05'&&i>=2){
   assert.equal(fragment.textContent,v.files['example.yml'])
   const selected=all('#docPage .syntax-current').map(line=>Number(line.dataset.line))
   assert.deepEqual(selected,[[1,2,4,5,6],[5,8],[8,9,10,11],[9]][i-2])
  }
  const rows=all('#syntaxTable tbody tr')
  assert.ok(rows.length>0&&rows.length<=4)
  for(const tr of rows){
   actual.push(Array.from(tr.cells,td=>td.textContent))
   tr.focus()
   const marks=all('#docPage .syntax-match')
   assert.ok(marks.length&&marks.every(line=>line.classList.contains('syntax-current')&&line.textContent.trim()),route()+' '+tr.cells[0].textContent)
   tr.blur()
  }
  if(next.disabled)break
  press('ArrowDown')
 }
 assert.deepEqual(seenFiles,new Set(Object.keys(v.files||{})),route())
 assert.deepEqual(actual,v.groups.flatMap(group=>group.rows),route())
 const last=text('syntaxTable'),snippet=fragment.textContent
 press('s','KeyS')
 assert.ok($('syntaxTable').closest('[hidden]')&&!$('syntaxCode').hidden)
 assert.equal(text('slideTitle'),v.title)
 const commands=all('#docPage .syntax-commands pre').map(pre=>pre.textContent)
 const lastStep=v.steps.at(-1)
 const result=lastStep.command.startsWith('cat ')?lastStep.output:v.out
 assert.deepEqual(commands,[v.prepare,v.commands,result].filter(Boolean))
 if(v.id==='06')assert.equal(result,'curl\ngit\ncount=2')
 checkLog(d.querySelector('#docPage .syntax-commands .log-expand'),v.transcript)
 for(const [i,src] of Object.values(v.files||{}).entries()){
  if(i)press('ArrowDown')
  assert.equal(d.querySelector('#docPage .syntax-source pre').textContent,src)
 }
 press('s','KeyS')
 assert.ok(!$('syntaxTable').closest('[hidden]')&&$('syntaxCode').hidden)
 assert.equal(text('syntaxTable'),last)
 assert.equal(fragment.textContent,snippet)
 for(let i=0;i<20&&!d.querySelector('#docPage .syntax-pager button').disabled;i++)press('ArrowUp')
}

function checkPractice(parent,cases){
 const buttons=Array.from(parent.querySelectorAll('[data-case]'))
 assert.equal(buttons.length,3,route())
 const reveal=parent.querySelector('.case-reveal')
 const result=reveal.nextElementSibling
 const states=new Set()
 for(const [index,button] of buttons.entries()){
  if(index===1)press('ArrowDown')
  else button.click()
  assert.equal(button.getAttribute('aria-pressed'),'true')
  assert.equal(reveal.getAttribute('aria-expanded'),'false')
  const log=parent.querySelector('.case-log')
  assert.ok(log.hidden)
  assert.ok(result.hidden&&!result.textContent.trim())
  const code=Array.from(parent.querySelectorAll('.case-line'),el=>el.textContent).join('\n')
  const marks=Array.from(parent.querySelectorAll('.case-line.marked'),el=>+el.dataset.number)
  assert.ok(code.trim()&&marks.length,route())
  if(index===1)press('r','KeyR')
  else reveal.click()
  assert.ok(!result.hidden&&result.querySelector('pre').textContent.length)
  assert.ok(!result.querySelector('h1'),route())
  if(cases){
   const variant=cases[index]
   assert.equal(button.textContent,variant.label)
   assert.equal(code,variant.code)
   assert.deepEqual(marks,variant.mark)
   assert.equal(parent.querySelector('.case-command').textContent,variant.command||'')
   assert.equal(result.querySelector('pre').textContent,variant.out)
   assert.equal(result.querySelector('div').textContent,variant.why)
   const steps=practiceLogs(route().split('/')[1],index)
   assert.equal(!log.hidden,!!steps)
   if(steps)checkLog(log,steps)
   if(route()==='#show/04/9')assert.match(variant.out,/^NAME=api\n/)
  }
  states.add(code+result.textContent)
 }
 assert.equal(states.size,3,route())
 reveal.click()
 assert.ok(result.hidden)
}

function checkLog(button,steps){
 button.click()
 const dialog=$('outputDialog')
 assert.ok(dialog.open,route())
 assert.deepEqual(all('#outputDialog .log-step').map(part=>({
  command:part.querySelector('.log-command').textContent,
  output:part.querySelector('.log-response')?.textContent||''
 })),steps.map(({command,output})=>({command,output})),route())
 press('Escape')
 assert.ok(!dialog.open&&shown())
 // The JSDOM dialog stub does not dispatch the native close event.
 dialog.remove()
}

function checkFiles(){
 const picker=$('demoPick')
 if(!picker)return
 const code=d.querySelector('#docPage .demo-file')
 const output=d.querySelector('#docPage .demo-output')
 for(const option of Array.from(picker.options).slice(1)){
  option.selected=true
  picker.dispatchEvent(new w.Event('change'))
  assert.ok(!code.hidden&&output.hidden)
  assert.equal(code.textContent,read('../examples/intro/'+option.value).trimEnd())
 }
 picker.selectedIndex=0
 picker.dispatchEvent(new w.Event('change'))
 assert.ok(code.hidden&&!output.hidden)
}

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

function checkTargets(page){
 const choices=all('[data-target]')
 const code=all('.targets pre')
 const inventory=read('../examples/intro/inventory.yml').trimEnd()
 const play=read('../examples/intro/hello.yml').trimEnd()
 const patterns=['web','blue','all','ungrouped','localhost','db']
 const hosts=['blue, green','blue','blue, green','0 целей','localhost','0 целей']
 const names=page.id==='inventory'
 assert.equal(choices.length,names?6:2)
 for(const [i,b] of choices.entries()){
  if(i===1)press('ArrowDown')
  else b.click()
  assert.equal(b.getAttribute('aria-pressed'),'true')
  assert.equal(all('[data-target][aria-pressed=true]').length,1)
  if(names){
   assert.equal(code[0].textContent,inventory)
   assert.equal(code[1].textContent,play.replace('hosts: web','hosts: '+patterns[i]))
   assert.equal(d.querySelector('.target-result strong:last-of-type').textContent,hosts[i])
   const hits=all('.target-columns > .d-code .active').map(e=>e.textContent.trim())
   assert.deepEqual(hits.filter(l=>l.endsWith('{}')),i<3?hosts[i].split(', ').map(h=>h+': {}'):[])
   if(i===0)assert.ok(hits.includes('web:'))
  }else{
   assert.equal(code[0].textContent,read('../examples/kernel.yml').trimEnd())
   const command='ansible-playbook -i '+(i?'.state/hosts.yml':'examples/intro/inventory.yml')+' examples/kernel.yml'
   assert.equal(d.querySelector('.target-command code').textContent,command)
   assert.equal(all('.target-map div').length,i?2:1)
   const run=page.visual.runs[i]
   assert.equal(run.command,command)
   const results=all('.target-map strong').map(e=>e.textContent)
   assert.deepEqual(results,i?['blue Linux','green Linux']:['blue Darwin','green Darwin'])
   for(const msg of results)assert.ok(run.output.includes('"msg": "'+msg+'"'))
   assert.match(run.output,/PLAY RECAP[\s\S]+blue +: ok=2[\s\S]+green +: ok=2/)
   checkLog(d.querySelector('.target-output'),[run])
  }
 }
 press('ArrowUp')
 assert.equal(choices.at(-2).getAttribute('aria-pressed'),'true')
}

function checkSSH(){
 const diagram=()=>d.querySelector('.ssh-route').textContent
 assert.match(diagram(),/127\.0\.0\.1[\s\S]*50001/)
 const [blue,green]=all('[data-ssh-node]')
 green.click()
 assert.match(diagram(),/50002[\s\S]*green:22/)
 press('ArrowDown')
 assert.match(diagram(),/known_hosts[\s\S]*\[127\.0\.0\.1\]:50002/)
 press('ArrowDown')
 assert.match(diagram(),/\.state\/id_ed25519[\s\S]*authorized_keys/)
 press('ArrowDown')
 assert.match(diagram(),/green \| SUCCESS[\s\S]*"ping": "pong"/)
 blue.click()
 assert.match(diagram(),/blue \| SUCCESS/)
 assert.match(text('docNotes'),/\.\/lab ansible blue -m ping/)
 press('ArrowUp')
 assert.equal(all('[data-ssh-step]')[2].getAttribute('aria-pressed'),'true')
}

function checkWidget(){
 if($('vNext'))checkFrames()
 if(d.querySelector('.v-fix')){
  kinds.fix++
  assert.notEqual(d.querySelector('.v-wrong pre').textContent,d.querySelector('.v-right pre').textContent)
  assert.ok(d.querySelector('.v-outcome').textContent.trim().length>0)
 }
 if($('vResult')){
  kinds.experiment++
  const states=new Set()
  for(const b of all('[data-input]')){
   b.click()
   assert.equal(b.getAttribute('aria-pressed'),'true')
   states.add(text('vResult')+text('vStatus'))
  }
  assert.ok(states.size>=2,route())
  if($('vEdit')){
   $('vEdit').value='<i>v3</i>'
   $('vEdit').dispatchEvent(new w.Event('input'))
   assert.ok(!$('vResult').querySelector('i'))
   assert.ok(text('vResult').includes('<i>v3</i>')||text('vResult').includes('цифры'))
  }
  $('vReset').click()
  assert.equal(all('[data-input]')[0].getAttribute('aria-pressed'),'true')
 }
 if($('vPublish')){
  kinds.site++
  assert.match(text('v-blue'),/v1/)
  $('vPublish').click()
  assert.match(text('v-blue'),/v2/)
  assert.match(text('v-green'),/v1/)
  $('vPublish').click()
  assert.equal(text('v-blue'),text('v-green'))
  $('vReset').click()
  assert.match(text('v-blue'),/v1/)
 }
 if($('vOutput')){
  kinds.preview++
  choose('[data-release="v2"]')
  assert.match(text('vSource'),/{{ release }}/)
  assert.equal(text('vOutput'),'Версия v2')
  choose('[data-syntax="number"]')
  assert.equal(text('vOutput'),'Версия v1')
  choose('[data-syntax="word"]')
  assert.equal(text('vOutput'),'Версия release')
  $('vReset').click()
  assert.equal(text('vOutput'),'Версия v1')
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
  assert.match(text('docPractice'),/К заданию 02/)
 }
}

try{
 w.eval(read('dist/app.js'))
 await delay(50)
 assert.ok(shown())
 assert.equal(full.length,226)
 assert.deepEqual(full.filter(p=>p.id==='keys').map(p=>p.key),[1,5,2,4,3,6,8,7,9])
 const vm=full.find(p=>address(p)==='keys/6').visual.text
 assert.ok(read('../lessons/10.md').includes(vm))
 assert.doesNotMatch(vm,/ansible_password|PRIVATE KEY/)
 assert.equal(address(lessonPlan[9]),'inventory/2')
 assert.equal(address(lessonPlan[30]),'ssh/6')
 assert.equal(address(lessonPlan[32]),'11/1')
 for(const [ref,file] of [['inventory/4','examples/intro/inventory.yml'],['inventory/5','inventory.yml'],['10/4','examples/kernel.yml']]){
  assert.equal(full.find(p=>address(p)===ref).visual.text,read('../'+file).trimEnd())
 }
 assert.equal(full.filter(p=>p.visual.type==='syntax').length,30)
 assert.equal(full.filter(p=>p.visual.type==='practice').length,30)
 const screen=read('../examples/intro/screen.yml').trimEnd()
 const yamlCases=full.find(p=>p.id==='yaml'&&p.key===9).visual.cases
 assert.equal(yamlCases[0].code,screen)
 assert.equal(yamlCases[1].code,screen.replace('        msg:', '      msg:'))
 assert.equal(yamlCases[2].code,screen)
 assert.match(yamlCases[1].out,/conflicting action statements/)
 assert.deepEqual([yamlCases[0].out,yamlCases[2].out],['Версия v1','Версия v2'])
 assert.deepEqual(chapters.map(c=>c.id),ids)
 assert.equal(counter(),num(1+full.findIndex(p=>address(p)==='10/2'))+' / '+full.length)
 assert.ok(!$('docTheory').hidden)
 press('t','KeyT')
 assert.ok($('docCompanion').open)
 const detail=d.querySelector('#docCompanion .reading')
 const first=detail.textContent
 press('ArrowRight')
 assert.notEqual(detail.textContent,first)
 press('ArrowLeft')
 assert.equal(detail.textContent,first)
 press('Escape')
 assert.ok(!$('docCompanion').open)
 assert.equal(route(),'#show/10/2')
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
 $('docLessons').click()
 assert.ok($('docPicker').open)
 assert.equal(all('[data-open-lesson]').length,15)
 assert.equal(d.querySelector('#docPicker [aria-current=page]').dataset.openLesson,'10')
 const search=d.querySelector('#docPicker input')
 for(const [term,id] of [['1','01'],['11','11'],['группы и узлы','11'],['ssh-keygen','10'],['ключи ssh','10'],['HOST_VARS','11'],['group_vars','11'],['роли','09'],['nomatch',null]]){
  search.value=term
  search.dispatchEvent(new w.Event('input'))
  assert.deepEqual(all('[data-open-lesson]:not([hidden])').map(b=>b.dataset.openLesson),id?[id]:[])
  assert.equal(d.querySelector('#docPicker [role=status]').hidden,!!id)
 }
 press('ArrowRight')
 press('Escape')
 assert.ok(!$('docPicker').open)
 assert.equal(route(),'#docs/10/2')
 $('docLessons').click()
 assert.equal(search.value,'')
 choose('[data-open-lesson="11"]')
 assert.equal(route(),'#docs/11/1')
 assert.ok(d.querySelector('.node-diagram'))
 assert.ok(!$('docPicker').open)
 topic('start').click()
 assert.equal(counter(),'01 / '+full.length)
 assert.ok($('docPrev').disabled)
 $('docPresent').click()
 for(let i=1;i<=full.length;i++){
  const hash=route()
  assert.ok(shown())
  assert.match(hash,/^#show\/[a-z0-9]+\/[1-9]$/)
  const [,id,key]=hash.split('/')
  assert.equal(hash,'#show/'+address(full[i-1]))
  assert.equal(counter(),num(i)+' / '+full.length)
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
  assert.match(text('docPractice'),/К заданию (0[1-9]|1[0-5])$/)
  assert.ok($('docAnswer').hidden)
  $('docReveal').click()
  assert.ok(!$('docAnswer').hidden&&text('docAnswer').length>18)
  press('a','KeyA')
  assert.ok($('docAnswer').hidden)
  if(key==='7')checkSyntax(full[i-1].visual)
  else assert.ok(!$('docSyntaxQuick').hidden)
  if(key==='9')checkPractice($('docPage'),full[i-1].visual.cases)
  if(full[i-1].visual.type==='demo'){
   const {steps}=full[i-1].visual
   assert.deepEqual(all('#docPage .log-response').map(el=>el.textContent),steps.map(s=>s.output).filter(Boolean))
   checkLog(d.querySelector('#docPage .demo-output .log-expand'),steps)
  }
  checkFiles()
  if(full[i-1].visual.type==='targets')checkTargets(full[i-1])
  if(hash==='#show/keys/1')checkSSH()
  if(hash==='#show/11/1')checkNodeVars()
  if(hash==='#show/11/8'){
   const weights=[['10','10'],['10','30'],['40','40'],['50','50']]
   for(const [index,b] of all('[data-input]').entries()){
    b.click()
    assert.deepEqual(Array.from(text('vResult').matchAll(/WEIGHT=(\d+)/g),m=>m[1]),weights[index])
   }
  }
  checkWidget()
  assert.equal(route(),hash)
  press('ArrowRight')
 }
 assert.equal(new Set(seen.values()).size,full.length)
 assert.deepEqual(kinds,{walk:26,scene:6,fix:19,site:1,preview:1,model:1,progress:1,experiment:15})
 for(const id of ids)for(let k=1;k<=(/^\d+$/.test(id)?5:3);k++)assert.ok(seen.has('#show/'+id+'/'+k))
 assert.ok($('docNext').disabled)
 press('ArrowLeft')
 assert.equal(counter(),(full.length-1)+' / '+full.length)
 press('Home')
 assert.equal(counter(),'01 / '+full.length)
 press('End')
 assert.equal(counter(),full.length+' / '+full.length)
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
 for(const [id,key] of [['docExample',4],['docMistake',5],['docSyntax',7]]){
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
  const slide=lessonPlan[i-1]
  if(i===30){
   checkSSH()
   choose('.ssh-link')
   assert.equal(route(),'#show/keys/2')
   $('docClass').click()
   assert.equal(route(),'#class/30')
  }
  if(i===32){
   $('docLessons').click()
   choose('[data-open-lesson="11"]')
   assert.equal(route(),'#show/11/1')
   assert.equal(text('docClass'),'К лекции')
   $('docClass').click()
   assert.equal(route(),'#class/32')
  }
  if(i===33)checkNodeVars()
  assert.equal(title,slide.title)
  covered.add(slide.id)
  assert.ok(seen.has('#show/'+address(slide)))
  assert.ok($('docDeep'))
  if(slide.id!=='home'){
   const content=$('docPage').innerHTML
   if(i===13)press('d','KeyD')
   else $('docDemo').click()
   assert.ok($('practiceDialog').open)
   checkPractice($('practiceDialog'))
   if([13,15,16].includes(i))assert.match(text('practiceDialog'),/release=v2/)
   if([18,19].includes(i))assert.match(text('practiceDialog'),/notice.yml/)
   press('Escape')
   assert.ok(!$('practiceDialog').open&&shown())
   assert.equal($('docPage').innerHTML,content)
   assert.equal(route(),'#class/'+i)
  }else assert.equal($('docDemo'),null)
  if(i===13){
   const lines=d.querySelector('.v-walk').innerHTML
   press('s','KeyS')
   assert.ok($('syntaxDialog').open)
   assert.match(d.querySelector('#syntaxDialog .syntax-fragment pre').textContent,/release: v1/)
   const tokens=text('quickSyntaxTable')
   press('ArrowRight')
   assert.notEqual(text('quickSyntaxTable'),tokens)
   assert.match(d.querySelector('#syntaxDialog .syntax-fragment pre').textContent,/inventory_hostname/)
   $('quickSyntaxExample').click()
   assert.match(text('quickSyntaxCode'),/job: backup/)
   press('Escape')
   assert.ok(!$('syntaxDialog').open&&shown())
   assert.equal(route(),'#class/13')
   assert.equal(d.querySelector('.v-walk').innerHTML,lines)
   press('g','KeyG')
   assert.ok($('docDictionary').open)
   assert.equal(all('#termList dt').length,terms.length)
   assert.match(d.querySelector('#termList dl').textContent,/Плейбук|Переменная|Модуль/)
   $('termSearch').value='JINJA2'
   $('termSearch').dispatchEvent(new w.Event('input'))
   assert.match(text('termList'),/Jinja2/)
   assert.ok(all('#termList dt').length<terms.length)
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
 console.log(full.length,'slides, interactive visuals, 45-slide class, deep links, practice and handoff OK')
}finally{w.close()}
