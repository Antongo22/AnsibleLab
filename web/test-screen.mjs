import {references} from './test-references.mjs'
// Test the shipped bundle in a fresh, offline browser with only synthetic student data.
import assert from 'node:assert/strict'
import {readFileSync as read, readdirSync, mkdirSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {full,lessonPlan} from './src/deck.js'
import {checkReading} from './test-reading-screen.mjs'

const browser=await chromium.launch()
const errors=[]
try{
 const [width,height]=(process.env.SCREEN_SIZE||'1280x720').split('x').map(Number)
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
 const solutionRequests=[],saves=[]
 let online=false
 page.on('pageerror',e=>errors.push(String(e)))
 await page.route('**/*',route=>{
  const request=route.request(),{pathname,origin}=new URL(request.url())
  if(origin!=='https://lab.invalid')return route.abort()
  if(pathname==='/api/state')return route.fulfill({json:{hosts:online?{blue:51002,green:51004}:{},passed:[]}})
  if(pathname==='/api/references')return route.fulfill({json:references(request.postDataJSON().lesson,online)})
  if(pathname==='/api/save'){
   saves.push(request.postDataJSON())
   return route.fulfill({json:{revision:'b',passed:[]}})
  }
  if(pathname==='/api/lesson'||pathname==='/api/solution'){
   const {lesson}=request.postDataJSON()
   assert.match(lesson,/^\d\d$/)
   const solution=pathname==='/api/solution'
   const base=(solution?'../solutions/':'../starters/')+lesson+'/'
   const files=Object.fromEntries(readdirSync(base,{recursive:true}).sort()
    .filter(name=>/\.(j2|yml|cfg)$/.test(name)).map(name=>[name,read(base+name,'utf8')]))
   if(solution){
    solutionRequests.push(lesson)
    return route.fulfill({json:files})
   }
   return route.fulfill({json:{text:read('../lessons/'+lesson+'.md','utf8'),references:references(lesson,online),files,original:files,hasSolution:true,outputs:{},revision:'a'}})
  }
  if(pathname==='/')return route.fulfill({path:'index.html'})
  if(/^\/[\w.-]+\.(js|css|woff2|svg)$/.test(pathname))return route.fulfill({path:'dist'+pathname})
  errors.push('Unexpected request '+pathname)
  return route.abort()
 })
 const dir=process.env.SCREEN_DIR
 if(dir)mkdirSync(dir,{recursive:true})
 for(const [hash,pages] of [['show',full],['class',lessonPlan]]){
  await page.goto('https://lab.invalid/#'+hash)
  await page.locator('#slideTitle').waitFor({timeout:5000})
  await page.evaluate(()=>document.fonts.ready)
  const report=await page.evaluate(({total,hash,topics})=>{
   const $=id=>document.getElementById(id)
   const failures=[],gaps=new Map(),theory=new Set()
   const check=()=>{
    for(const box of document.querySelectorAll('.d-head,.d-top,.d-foot,#docSteps,.d-visual,.d-table,.d-code,.v-pane,.d-quiz,#docScroll,.v-picture,.v-bar,#syntaxDialog[open],#practiceDialog[open],.case-choices,.case-result,.case-code pre,.demo-file,.demo-compact .log-scroll')){
     const gap=Math.max(box.scrollWidth-box.clientWidth,box.scrollHeight-box.clientHeight)
     if(gap>1){
      const label=location.hash+' '+(box.id||box.className)
      gaps.set(label,Math.max(gap,gaps.get(label)||0))
     }
    }
   }
   let states=0,syntaxViews=0,variants=0,files=0
   function demo(container,inspect){
    const choices=container.querySelectorAll('[data-case]')
    if(choices.length<2)failures.push(location.hash+' variants')
    for(const choice of choices){
     choice.click()
     inspect()
     container.querySelector('.case-reveal').click()
     inspect()
     if(!container.querySelector('.case-result pre').textContent)failures.push(location.hash+' result')
     variants++
    }
   }
   function syntax(container,inspect){
    const example=container.querySelector('.syntax-toggle')
    const next=container.querySelector('.syntax-pager button:last-child')
    const fragment=container.querySelector('.syntax-fragment')
    const table=container.querySelector('.syntax-table')
    const verify=()=>{
     inspect()
     syntaxViews++
     if(example.getAttribute('aria-expanded')==='true')return
     const a=fragment.getBoundingClientRect(),b=table.getBoundingClientRect()
     if(!a.width||!b.width||!fragment.querySelector('pre').textContent.trim()||
       a.right>b.left||Math.abs(a.top-b.top)>1)failures.push(location.hash+' syntax columns')
    }
    verify()
    for(let i=0;!next.disabled&&i<20;i++){next.click();verify()}
    if(!next.disabled)failures.push(location.hash+' syntax navigation')
    example.click()
    verify()
    for(const option of container.querySelectorAll('.syntax-source option')){
     option.selected=true
     option.parentNode.dispatchEvent(new Event('change'))
     verify()
    }
    example.click()
    verify()
   }
   for(let i=0;i<total;i++){
    const inspect=()=>{
     check()
     $('docReveal').click()
     check()
     $('docReveal').click()
     states++
    }
    if(!location.hash.startsWith('#'+hash+'/')||Number($('docCounter').querySelector('b').textContent)!==i+1)failures.push(location.hash)
    if($('docBash').hidden===/^\d\d$/.test(topics[i]))failures.push(location.hash+' Bash button')
    if(location.hash==='#show/keys/8'){
     const log=document.querySelector('.demo-output .log-scroll')
     if(!log.textContent.includes('"ping": "pong"')||log.scrollHeight>log.clientHeight+1)failures.push('SSH response clipped')
    }
    inspect()
    if($('docPage').querySelector('[data-case]'))demo($('docPage'),inspect)
    if($('docDemo')){
     $('docDemo').click()
     if(!$('practiceDialog').open)failures.push(location.hash+' demo')
     demo($('practiceDialog'),check)
     $('practiceDialog').querySelector('.modalHead button').click()
    }
    const picker=$('demoPick')
    if(picker)for(const option of picker.options){
     option.selected=true
     picker.dispatchEvent(new Event('change'))
     inspect()
     if(option.value)files++
    }
    if($('docSyntaxQuick').hidden){
     syntax($('docPage'),inspect)
    }else{
     $('docSyntaxQuick').click()
     const panel=$('syntaxDialog')
     if(!panel.open)failures.push(location.hash+' syntax')
     syntax(panel,check)
     panel.querySelector('.modalHead button').click()
    }
    for(const b of document.querySelectorAll('[data-frame],[data-ssh-step],[data-ssh-node],[data-target],[data-vars],[data-input],[data-syntax],[data-release],#vPublish,#vPlan,#vApply')){
     b.click()
     inspect()
     if(b.id==='vPublish'){b.click();inspect()}
    }
    // In the paced lecture the hash contains the slide number, not the lesson ID.
    const topic=topics[i]
    if(/^\d\d$/.test(topic)&&!theory.has(topic)){
     if($('docTheory').hidden)failures.push(topic+' hidden theory')
     $('docTheory').click()
     const panel=$('docCompanion')
     if(!panel.open||!$('partName').textContent.startsWith('Урок '+topic+' ·'))failures.push(topic+' missing theory')
     for(const option of panel.querySelectorAll('option')){
      option.selected=true
      option.parentNode.dispatchEvent(new Event('change'))
      const body=panel.querySelector('.reading')
      if(body.textContent.trim().length<15||body.scrollWidth>body.clientWidth+2||panel.scrollWidth>panel.clientWidth+2)failures.push(topic+' '+option.label)
     }
     theory.add(topic)
     panel.querySelector('button').click()
    }
    if(i+1<total)$('docNext').click()
   }
   if(!$('docNext').disabled||theory.size!==15)failures.push('missing pages')
   return {failures,states,syntaxViews,variants,files,gaps:[...gaps]}
  },{total:pages.length,hash,topics:pages.map(item=>item.id)})
  console.log(hash,pages.length,'slides,',report.states,'states with answers closed and open,',report.syntaxViews,'syntax views,',report.variants,'practice variants,',report.files,'source views')
  errors.push(...report.failures,...report.gaps)
 }
 for(const w of [width,320]){
  await page.setViewportSize({width:w,height})
  for(const n of [10,30,31,33]){
   await page.goto('https://lab.invalid/#class/'+n)
   const control=page.locator(n===33?'[data-vars]':n===30?'[data-ssh-step],[data-ssh-node]':'[data-target]')
   await control.first().waitFor()
   for(const option of await control.all()){
    await option.click()
    assert.equal(await option.getAttribute('aria-pressed'),'true')
    assert.ok(await page.locator('#docScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    if(n===31){
     await page.locator('.target-output').click()
     assert.match(await page.locator('#outputDialog .log-response').textContent(),/PLAY RECAP/)
     await page.keyboard.press('Escape')
     assert.equal(await option.getAttribute('aria-pressed'),'true')
    }
   }
  }
 }
 await page.setViewportSize({width,height})
 console.log('Target selection, local vs SSH and variable sources on desktop and phone')
 // A missing first line must fail even when the remaining suffix looks valid.
 const journal=page.locator('#outputDialog[open]')
 for(const w of [width,320]){
  await page.setViewportSize({width:w,height})
  await page.goto('https://lab.invalid/#show/06/7')
  await page.locator('#syntaxExample').click()
  const file=page.locator('#docPage .run-log')
  assert.equal(await file.textContent(),'curl\ngit\ncount=2')
  assert.ok(await file.evaluate(el=>el.clientHeight>=el.scrollHeight-1))
  await page.locator('#docPage .log-expand').click()
  assert.equal(await journal.locator('.log-response').last().textContent(),await file.textContent())
  assert.match(await journal.locator('.log-response').first().textContent(),/ansible.builtin.template[\s\S]+PLAY RECAP/)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#syntaxCode').isVisible())
  await page.goto('https://lab.invalid/#show/15/3')
  await page.locator('#docPage .log-expand').click()
  for(const panel of [journal,journal.locator('.log-scroll')]){
   assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  await journal.locator('select').selectOption({index:10})
  assert.equal(await journal.locator('.log-response').last().textContent(),'<h1>green / v1</h1>')
  assert.ok(await journal.locator('.log-scroll').evaluate(el=>el.scrollTop>0&&el.scrollHeight-el.scrollTop<=el.clientHeight+1))
  await page.keyboard.press('Escape')
  assert.ok(page.url().endsWith('#show/15/3'))
 }
 await page.setViewportSize({width,height})
 console.log('Full template output, long transcripts and last command on desktop and phone')
 for(const w of [width,320]){
  await page.setViewportSize({width:w,height})
  const lessonUrl=w===width?'#class/28':'#show/09/7'
  await page.goto('https://lab.invalid/'+lessonUrl)
  if(w===width)await page.keyboard.press('t')
  else await page.locator('#docTheory').click()
  const chooser=page.locator('#docCompanion select')
  const index=await chooser.locator('option').evaluateAll(options=>options.findIndex(o=>o.textContent.includes('Схема.')))
  assert.ok(index>=0)
  await chooser.selectOption({index})
  const flow=page.locator('#docCompanion .role-flow')
  for(const [i,days] of [7,14,30].entries()){
   await flow.locator('button').nth(i).click()
   assert.equal(await flow.locator('.role-files div:last-child strong').textContent(),'KEEP_DAYS='+days)
   assert.ok(await flow.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  await flow.locator('summary').click()
  assert.match(await flow.locator('pre').textContent(),/custom.yml -e days=30[\s\S]*PLAY RECAP[\s\S]*KEEP_DAYS=30$/)
  assert.ok(await page.locator('#docCompanion .reading').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await page.keyboard.press('Escape')
  assert.ok(page.url().endsWith(lessonUrl))
 }
 await page.setViewportSize({width,height})
 console.log('Lesson 09 role parameters on desktop and phone')
 await page.goto('https://lab.invalid/#show/05/7')
 const field=page.locator('#syntaxTable tbody tr').filter({hasText:'item.name'})
 const mark=page.locator('#docPage .syntax-match')
 await field.hover()
 assert.match(await mark.textContent(),/msg: .*item.name/)
 await page.mouse.move(0,0)
 assert.equal(await mark.count(),0)
 await field.focus()
 assert.match(await mark.textContent(),/msg: .*item.name/)
 await page.keyboard.press('ArrowDown')
 assert.equal(await mark.count(),0)
 assert.match(await page.locator('#docPage .syntax-fragment pre').textContent(),/item.enabled/)
 const disks=read('../examples/syntax/05/example.yml','utf8').trimEnd()
 const code=page.locator('#docPage .syntax-fragment pre')
 for(let i=3;i<=5;i++){
  await page.keyboard.press('ArrowDown')
  assert.equal(await code.textContent(),disks)
 }
 assert.deepEqual(await code.locator('.syntax-current').evaluateAll(lines=>lines.map(el=>el.dataset.line)),['8','9','10','11'])
 await page.locator('#syntaxTable tbody tr').filter({hasText:'отступ'}).hover()
 assert.deepEqual(await mark.evaluateAll(lines=>lines.map(el=>el.dataset.line)),['8','10','11'])
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:text=>window.copied=text}}))
 await page.locator('#docPage .syntax-fragment .syntax-copy').click()
 assert.equal(await page.evaluate(()=>window.copied),disks)
 await page.evaluate(()=>{delete navigator.clipboard;delete window.copied})
 for(const w of [320,390]){
  await page.setViewportSize({width:w,height:820})
  const fragment=await page.locator('#docPage .syntax-fragment').boundingBox()
  const table=await page.locator('#syntaxTable').boundingBox()
  assert.ok(fragment.y+fragment.height<=table.y)
  assert.ok(await page.locator('#docScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await page.setViewportSize({width,height})
 console.log('Full syntax examples, persistent highlighting, exact copy and stacked layout on phones')
 for(const w of [width,320]){
  await page.setViewportSize({width:w,height})
  await page.goto('https://lab.invalid/#10')
  await page.locator('#num').getByText('Урок 10').waitFor()
  // Restore the last exercise from localStorage on a page with no hash.
  await page.goto('https://lab.invalid/?width='+w)
  await page.locator('#num').getByText('Урок 10').waitFor()
  await page.locator('#tabs button').nth(1).click()
  const slideButton=page.locator('#lessonSlides')
  assert.ok(await slideButton.isVisible())
  assert.ok(await page.locator('.lesson-nav').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await slideButton.click()
  assert.ok(page.url().endsWith('#docs/10/1'))
  await page.locator('#docLessons').click()
  const picker=page.locator('#docPicker')
  assert.ok(await picker.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await picker.locator('input').fill('host_vars')
  const row=picker.locator('[data-open-lesson]:visible')
  assert.equal(await row.count(),1)
  assert.match(await row.textContent(),/Группы и узлы/)
  await page.keyboard.press('ArrowDown')
  assert.ok(await row.evaluate(el=>document.activeElement===el))
  await page.keyboard.press('Enter')
  await page.locator('.node-diagram').waitFor()
  assert.ok(page.url().endsWith('#docs/11/1'))
  await page.goBack()
  await page.locator('#docs').waitFor({state:'hidden'})
  assert.ok(page.url().endsWith('#10'))
  assert.equal(await page.locator('#tabs .on').textContent(),'Теория')
 }
 await page.setViewportSize({width,height})
 console.log('Lesson slides, picker search and return to the exercise on desktop and phone')
 await checkReading(page,solutionRequests,dir)
 await page.goto('https://lab.invalid/#01')
 const content=page.locator('#editor .cm-content')
 const help=page.locator('#editorHelp')
 async function checkHelp(title){
  await page.waitForFunction(title=>{
   const card=document.querySelector('#editorHelp')
   if(card?.querySelector('strong').textContent!==title)return false
   const box=card.getBoundingClientRect()
   return box.top>=0&&box.bottom<=innerHeight+1&&box.left>=0&&box.right<=innerWidth+1
  },title,{timeout:3000})
  assert.ok(await help.locator('code').textContent())
  assert.equal(await help.locator('p').count(),2)
  assert.ok(await help.locator('.help-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await content.getByText('msg',{exact:true}).waitFor()
 await page.evaluate(()=>document.fonts.ready)
 const original=await content.innerText()
 const moduleName=content.getByText('ansible.builtin.debug',{exact:true})
 const bounds=await moduleName.boundingBox()
 await page.mouse.move(bounds.x+1,bounds.y+bounds.height/2)
 await page.mouse.down()
 await page.mouse.move(bounds.x+bounds.width-1,bounds.y+bounds.height/2,{steps:10})
 await page.mouse.up()
 await checkHelp('ansible.builtin.debug')
 assert.equal(await page.evaluate(()=>getSelection().toString()),'ansible.builtin.debug')
 if(dir)await page.screenshot({path:dir+'/module.png'})
 await page.keyboard.press('Escape')
 await page.keyboard.press('ArrowLeft')
 await moduleName.dblclick({position:{x:bounds.width-12,y:bounds.height/2}})
 await checkHelp('ansible.builtin.debug')
 assert.equal(await page.evaluate(()=>getSelection().toString()),'debug')
 if(dir)await page.screenshot({path:dir+'/debug.png'})
 await help.getByRole('button',{name:'Закрыть справку'}).click()
 assert.ok(await help.isHidden())
 await page.keyboard.press('ArrowLeft')
 for(let i=0;i<5;i++)await page.keyboard.press('Shift+ArrowRight')
 await checkHelp('ansible.builtin.debug')
 await page.keyboard.press('ArrowRight')
 assert.ok(await help.isHidden())
 await content.getByText('msg',{exact:true}).dblclick()
 await checkHelp('msg')
 await page.locator('#expand').click()
 await help.waitFor({state:'hidden',timeout:2000})
 await page.setViewportSize({width:320,height:640})
 await content.getByText('hosts',{exact:true}).dblclick()
 await checkHelp('hosts')
 await page.keyboard.press('Escape')
 assert.ok(await help.isHidden())
 assert.ok(await page.locator('body.full').count())
 assert.equal(await page.evaluate(()=>getSelection().toString()),'hosts')
 // CodeMirror virtualizes offscreen lines. Compare the entire document at its initial size.
 await page.setViewportSize({width,height})
 await page.locator('#expand').click()
 await content.getByText('msg',{exact:true}).waitFor({timeout:2500})
 assert.equal(await content.innerText(),original)
 assert.equal(saves.length,0)
 console.log('Selection help with mouse and keyboard, dismissal, unchanged text and narrow screens')
 for(let n=1;n<=15;n++){
  const id=String(n).padStart(2,'0')
  await page.locator('button.lesson').nth(n-1).click()
  await page.getByText('Урок '+id,{exact:true}).first().waitFor({timeout:3000})
  assert.ok(await page.locator('#filePicker').isVisible())
  if(n===4){
   assert.ok(await page.locator('#probeConfig').isVisible())
   assert.equal(await page.locator('#fileTabs .active').getAttribute('title'),'ansible.cfg')
   if(dir)await page.screenshot({path:dir+'/lesson-04.png'})
  }
  if(n===6){
   await content.getByText('{{ release }}',{exact:true}).dblclick()
   await checkHelp('release')
   await page.locator('#fileTabs button[title="main.yml"]').click()
   await help.waitFor({state:'hidden',timeout:2000})
  }
  const reading=page.locator('#reading')
  for(let tab=0;tab<3;tab++){
   await page.locator('#tabs button').nth(tab).click()
   if(tab===0)await page.locator('.self-check summary').click()
   if(tab===1){
    await page.selectOption('#readSection',{index:2})
    assert.ok(await reading.evaluate(box=>box.scrollTop>0),id)
   }
   if(await reading.evaluate(box=>box.scrollWidth>box.clientWidth+1))errors.push(id+' tab '+tab)
   if(dir&&n===1)await page.screenshot({path:dir+'/lesson-'+tab+'.png'})
  }
 }
 console.log('15 lessons, task, theory navigation and hint panels')

 // Lesson 15 ends with a long template path. Keep it selected across layout changes.
 const picker=page.locator('#filePicker'),menu=page.locator('#fileMenu')
 const names=readdirSync('../starters/15',{recursive:true}).filter(name=>/\.(j2|yml)$/.test(name)).sort()
 const refs=references('15')
 names.push(...Object.keys(refs))
 const leaf=name=>menu.locator('button[data-file="'+name+'"]')
 const docked=()=>page.locator('#ide').evaluate(el=>el.clientWidth>=680)
 let selected='main.yml'
 async function checkSelected(visible=undefined){
  if(visible===undefined)visible=await docked()
  await page.waitForFunction(show=>document.querySelector('#fileMenu').hidden!==show,visible,{timeout:2000})
  assert.equal(await picker.getAttribute('aria-expanded'),String(visible))
  assert.equal(await leaf(selected).getAttribute('aria-current'),'true')
  const path=refs[selected]?selected:'work/15/'+selected
  assert.equal(await leaf(selected).getAttribute('data-path'),path)
  assert.equal((await page.locator('#filePath span').allTextContents()).join('/'),path)
  assert.equal(await page.locator('#editor .cm-content').getAttribute('aria-label'),'Редактор '+selected)
  await page.waitForFunction(name=>{
   const active=document.querySelector('#fileTabs button.active')
   const inside=(element,parent)=>{
    const box=element.getBoundingClientRect(),bounds=parent.getBoundingClientRect()
    return box.width>0&&box.left>=Math.max(0,bounds.left)-1&&box.right<=Math.min(innerWidth,bounds.right)+1
   }
   return active?.title===name&&inside(active,active.parentElement)&&
    ['#ide','.source','.actions','#filePath','#fileTree'].every(sel=>{
     const box=document.querySelector(sel)
     return box.scrollWidth<=box.clientWidth+1
    })&&
    inside(document.querySelector('#filePicker'),document.querySelector('.titlebar'))
  },selected,{timeout:2000})
 }
 async function checkFiles(){
  await checkSelected()
  for(const name of names){
   if(await menu.isHidden())await picker.click()
   assert.equal(await picker.getAttribute('aria-expanded'),'true')
   await leaf(name).click({timeout:2500})
   selected=name
   await checkSelected()
  }
 }
 const treeTip=page.locator('.tree-help:visible')
 async function checkTreeTip(entry,pattern){
  const tip=page.locator('#'+await entry.getAttribute('aria-describedby'))
  await tip.waitFor({timeout:2000})
  assert.equal(await treeTip.count(),1)
  assert.match(await tip.innerText(),pattern)
  const box=await tip.boundingBox(),view=page.viewportSize(),row=await entry.boundingBox()
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=view.width&&box.y+box.height<=view.height)
  assert.ok(box.x>=row.x+row.width||box.x+box.width<=row.x||box.y+box.height<=row.y||box.y>=row.y+row.height)
  await checkSelected(true)
 }
 const tasksFile=leaf('roles/site/tasks/main.yml')
 for(const w of [320,390,1280,1920]){
  await page.setViewportSize({width:w,height:800})
  if(w===320){
   await picker.click()
   await tasksFile.hover()
   await checkTreeTip(tasksFile,/Задачи роли site/)
   await page.mouse.move(0,0)
   await treeTip.waitFor({state:'hidden',timeout:1500})
   // A real long press also produces a click after pointerup in Chromium.
   const touch=await page.context().newCDPSession(page)
   await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true})
   const row=await tasksFile.boundingBox()
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:row.x+30,y:row.y+10}]})
   await checkTreeTip(tasksFile,/Задачи роли site/)
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await checkTreeTip(tasksFile,/Задачи роли site/)
   await touch.detach()
   await page.keyboard.press('Escape')
   assert.equal(await treeTip.count(),0)
   await checkSelected(true)
   await page.keyboard.press('Escape')
  }
  if(w===1280){
   const handle=page.locator('#handle'),bounds=await page.locator('main').boundingBox()
   await handle.hover()
   await page.mouse.down()
   await page.mouse.move(bounds.x+bounds.width*.62,bounds.y+bounds.height/2)
   await page.mouse.up()
  }
  await checkFiles()
 }
 await page.locator('#expand').click()
 await checkSelected()
 for(const [entry,pattern] of [
  [leaf('roles/site/defaults/main.yml'),/release/],
  [leaf('roles/site/handlers/main.yml'),/flush_handlers/],
  [menu.locator('[data-path="work/15/roles/site/templates"]'),/Шаблоны роли/],
  [leaf('.state/hosts.yml'),/ansible_port/]
 ]){
  await entry.hover()
  await checkTreeTip(entry,pattern)
 }
 await page.keyboard.press('Escape')
 assert.equal(await treeTip.count(),0)
 await picker.focus()
 await page.keyboard.press('ArrowDown')
 await page.keyboard.press('Home')
 await checkTreeTip(menu.locator('[data-path="work"]'),/Твои задания/)
 await page.keyboard.press('End')
 await checkTreeTip(leaf('compose.yaml'),/Docker Compose/)
 await page.keyboard.press('Escape')
 await checkSelected(true)
 console.log('Tree descriptions on hover, keyboard focus and long press without switching files')
 // Expanding the editor docks the tree. Closing the tree frees the space.
 const editorWidth=async()=>page.locator('#editor').evaluate(el=>el.clientWidth)
 const narrow=await editorWidth()
 await picker.click()
 await checkSelected(false)
 assert.ok(await editorWidth()>narrow)
 await page.locator('#filePath').click()
 await checkSelected(true)
 await page.keyboard.press('Escape')
 await checkSelected(false)
 assert.ok(await page.locator('body.full').count())
 await picker.click()
 await page.locator('#treeFold').click()
 assert.ok(await leaf('roles/site/tasks/main.yml').isHidden())
 await page.locator('#fileTabs [title="roles/site/tasks/main.yml"]').click()
 selected='roles/site/tasks/main.yml'
 await checkSelected()
 assert.ok(await leaf(selected).isVisible())
 const tasks=menu.getByRole('button',{name:'tasks',exact:true})
 await tasks.click()
 assert.ok(await leaf(selected).isHidden())
 await page.locator('#filePath').click()
 assert.ok(await leaf(selected).isVisible())
 await menu.getByRole('button',{name:'Развернуть все папки'}).click()
 await checkFiles()
 await page.locator('#expand').click()
 await page.setViewportSize({width,height})
 await checkSelected()
 if(await menu.isHidden()){
  await picker.click()
  await page.keyboard.press('Escape')
  await checkSelected(false)
 }
 console.log('Lesson tree, breadcrumbs, folder toggles, tabs and file access on phones, split panes and expanded view')
 // The inventory is adjacent to student work but cannot enter a save payload.
 await page.goto('https://lab.invalid/#10')
 await page.locator('#openInventory').waitFor()
 await content.click()
 await page.keyboard.press('Control+Home')
 await page.keyboard.type('# draft')
 if(await menu.isHidden())await picker.click()
 await leaf('.state/hosts.yml').click()
 await page.locator('#refBar').waitFor()
 assert.equal(await content.getAttribute('contenteditable'),'false')
 assert.ok(await page.locator('#reset').isHidden())
 const inventory=await content.innerText()
 assert.match(inventory,/blue:[\s\S]*green:/)
 await content.click()
 await page.keyboard.type('do not write')
 await page.keyboard.press('Backspace')
 await page.keyboard.press('Control+z')
 assert.equal(await content.innerText(),inventory)
 await content.getByText('blue',{exact:true}).dblclick()
 await checkHelp('blue')
 await page.keyboard.press('Escape')
 online=true
 await page.locator('#refreshInventory').click()
 await content.getByText('51001',{exact:true}).waitFor({timeout:2500})
 assert.equal(await leaf('.state/hosts.yml').getAttribute('aria-current'),'true')
 await page.locator('#backToWork').click()
 assert.match(await content.innerText(),/# draft/)
 assert.equal(await content.getAttribute('contenteditable'),'true')
 await page.waitForTimeout(650)
 assert.equal(saves.length,1)
 assert.deepEqual(Object.keys(saves[0].files),['main.yml'])
 assert.match(saves[0].files['main.yml'],/# draft/)
 console.log('Read-only inventory, selection help, refresh and isolated autosave')
 // Edit only the mock buffers. Variable help must not fetch an answer or start Ansible.
 const solutionCount=solutionRequests.length
 const variable=page.locator('#variableHelp')
 async function openDraft(name){
  if(await menu.isHidden())await picker.click()
  await leaf(name).click({timeout:2200})
 }
 async function replaceDraft(text){
  await content.click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText(text)
 }
 async function hoverWord(word){
  await page.mouse.move(0,0)
  await variable.waitFor({state:'hidden',timeout:2000})
  const coords=await content.evaluate((el,word)=>{
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
   while(walker.nextNode()){
    const node=walker.currentNode,i=node.nodeValue.indexOf(word)
    if(i<0)continue
    const range=document.createRange()
    range.setStart(node,i)
    range.setEnd(node,i+word.length)
    const r=range.getBoundingClientRect()
    return [r.left+4,r.top+r.height/2]
   }
  },word)
  assert.ok(coords,word)
  await page.mouse.move(...coords)
  await variable.waitFor({timeout:2200})
  await page.waitForFunction(()=>{
   const box=document.querySelector('#variableHelp').getBoundingClientRect()
   return box.width>0&&box.left>=0&&box.right<=innerWidth+1&&box.top>=0&&box.bottom<=innerHeight+1
  },null,{timeout:1600})
  return variable.locator('.var-result samp').allTextContents()
 }
 await page.goto('https://lab.invalid/#11')
 await page.locator('#fileTabs [title="host_vars/green.yml"].active').waitFor({state:'attached'})
 await openDraft('main.yml')
 await replaceDraft('- hosts: web\n  tasks:\n    - debug:\n        msg: "{{ weight }}"\n')
 assert.deepEqual(await hoverWord('weight'),['10','10'])
 await page.keyboard.press('Escape')
 await openDraft('host_vars/green.yml')
 await replaceDraft('# edited\nweight: 42\n')
 await openDraft('main.yml')
 assert.deepEqual(await hoverWord('weight'),['10','42'])
 assert.match(await variable.innerText(),/work\/11\/host_vars\/green\.yml:2/)
 await variable.locator('[data-source="host_vars/green.yml"]').click({timeout:1800})
 assert.match(await page.locator('#editor .cm-activeLine').innerText(),/weight: 42/)
 await page.locator('#extra').click()
 await page.locator('#opt-params').click()
 await page.locator('#vars').fill('weight=92')
 await page.locator('#setVars').click()
 await page.setViewportSize({width:320,height:640})
 await content.getByText('weight',{exact:true}).scrollIntoViewIfNeeded()
 assert.deepEqual(await hoverWord('weight'),['92','92'])
 assert.match(await variable.innerText(),/Параметры запуска/)
 await page.keyboard.press('Escape')
 await content.getByText('weight',{exact:true}).dblclick()
 await help.locator('.var-card').waitFor({timeout:2000})
 assert.ok(await variable.isHidden())
 await page.keyboard.press('Escape')
 await page.setViewportSize({width,height})
 await page.goto('https://lab.invalid/#07')
 await page.locator('#fileMenu [data-path="work/07/main.yml"]').waitFor({state:'attached'})
 const kernelDraft='- hosts: localhost\n  tasks:\n    - command: uname -s\n      register: kernel\n    - debug: {msg: "{{ kernel.stdout }}"}\n'
 await replaceDraft(kernelDraft)
 assert.deepEqual(await hoverWord('kernel.stdout'),['Зависит от запуска'])
 await variable.getByRole('button',{name:'Закрыть подсказку'}).click({timeout:1800})
 await page.route('https://lab.invalid/api/start',route=>route.fulfill({json:{id:'test',code:0,output:'ok',observations:{localhost:{'kernel.stdout':'Linux'}}}}))
 await page.route('https://lab.invalid/api/outputs',route=>route.fulfill({json:{}}))
 await page.locator('#run').click()
 await page.locator('#result .finish').waitFor({timeout:2500})
 assert.deepEqual(await hoverWord('kernel.stdout'),['Linux'])
 assert.match(await variable.innerText(),/последний запуск/)
 await page.keyboard.press('Escape')
 await replaceDraft('# edit\n'+kernelDraft)
 assert.deepEqual(await hoverWord('kernel.stdout'),['Зависит от запуска'])
 assert.equal(solutionRequests.length,solutionCount)
 console.log('Variable hover and source navigation, per-node edits, extra vars, keyboard, phone and observation invalidation')
 if(dir)for(const route of ['show/yaml/9','show/13/9','show/15/9','class/1','class/13','class/19','show/01/7','show/06/7','show/13/7','show/14/7','docs/03/7','show/06/6']){
  await page.goto('https://lab.invalid/#'+route)
  await page.waitForTimeout(100)
  await page.screenshot({path:dir+'/'+route.replaceAll('/','-')+'.png'})
  if(route.endsWith('/9')||['class/13','class/19'].includes(route)){
   const modal=route.startsWith('class')
   if(modal)await page.keyboard.press('d')
   const panel=page.locator(modal?'#practiceDialog':'#docPage')
   await panel.locator('[data-case="1"]').click()
   await panel.locator('.case-reveal').click()
   await page.waitForTimeout(180)
   await page.screenshot({path:dir+'/'+route.replaceAll('/','-')+'-practice.png'})
   if(route==='show/yaml/9'){
    await page.evaluate(()=>document.body.classList.add('dark'))
    await page.waitForTimeout(180)
    await page.screenshot({path:dir+'/yaml-dark.png'})
    await page.evaluate(()=>document.body.classList.remove('dark'))
   }
   if(modal)await page.keyboard.press('Escape')
  }
  if(route.endsWith('/7')){
   await page.locator('#syntaxExample').click()
   await page.waitForTimeout(180)
   await page.screenshot({path:dir+'/'+route.replaceAll('/','-')+'-code.png'})
  }
  if(route==='class/13'){
   await page.keyboard.press('s')
   await page.screenshot({path:dir+'/quick.png'})
   await page.keyboard.press('Escape')
  }
  if(route==='show/06/6'){
   await page.locator('#docTheory').click()
   await page.screenshot({path:dir+'/theory.png'})
   await page.keyboard.press('Escape')
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
