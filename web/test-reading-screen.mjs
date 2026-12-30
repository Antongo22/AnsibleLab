import assert from 'node:assert/strict'
import {course} from './src/course.js'
import {lessonPlan} from './src/deck.js'

export async function checkReading(page,requests,dir){
 const address='https://lab.invalid/#class/'+(1+lessonPlan.findIndex(item=>item.id==='03'))
 await page.goto(address)
 await page.locator('#docBash').waitFor({timeout:3000})
 await page.evaluate(()=>document.fonts.ready)
 await page.keyboard.press('b')
 const dialog=page.locator('#lineDialog')
 await dialog.waitFor({timeout:2500})
 assert.equal(await dialog.locator('#lrLesson').inputValue(),'03')
 assert.ok(await dialog.locator('#lrFile').isHidden())
 assert.deepEqual(requests,[])
 if(dir)await page.screenshot({path:dir+'/reading-intro.png'})

 // Visit every real step and check the visible explanation. Only the source pane
 // may need to scroll, with the selected line always kept in view.
 const report=await page.evaluate(async()=>{
  const $=s=>document.querySelector(s)
  const lessons=Array.from($('#lrLesson').options,opt=>opt.value)
  const failures=[]
  function check(label,selectors){
   for(const el of document.querySelectorAll(selectors)){
    if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)
     failures.push(label+' '+(el.className||el.id||el.tagName))
   }
  }
  let steps=0
  for(const id of lessons){
   $('#lrLesson').value=id
   $('#lrLesson').dispatchEvent(new Event('change'))
   if($('#lrFile')||$('.lr-outcome')||!$('#lrReveal'))failures.push(id+' solution visible')
   check(id+' opening','#lineDialog,.lr-intro,.lr-body,.lr-head')
   $('#lrReveal').click()
   for(let n=0;n<150&&!$('#lrFile');n++)await new Promise(r=>setTimeout(r,20))
   if(!$('#lrFile'))throw Error(id+' '+$('.lr-hint')?.textContent)
   const files=new Set()
   for(let n=0;!$('.lr-outcome')&&n<100;n++){
    const active=$('.lr-lines [aria-current]'),src=$('.lr-lines'),file=$('#lrFile').value
    files.add(file)
    const label=id+' '+file+' '+active.firstChild.textContent
    check(label,'#lineDialog,.lr-layout,.lr-info,.lr-body,.lr-terminal,.lr-filebar,.lr-head,.lr-foot')
    const y=active.offsetTop-src.scrollTop
    if(y< -1||y+active.offsetHeight>src.clientHeight+1||src.scrollWidth>src.clientWidth+1)failures.push(label+' selected line')
    if(!$('.lr-info h2').textContent||!$('.lr-info pre').textContent)failures.push(label+' explanation')
    steps++
    $('#lrNext').click()
   }
   if(!$('.lr-script tr')||!$('.lr-script pre'))throw Error(id+' missing Bash comparison')
   check(id+' script','#lineDialog,.lr-outcome,.lr-body,.lr-outcome section,.lr-terminal')
   $('#lrNext').click()
   if(!$('.lr-result dl')||!$('.lr-result pre'))throw Error(id+' no summary')
   check(id+' result','#lineDialog,.lr-outcome,.lr-body,.lr-outcome section,.lr-terminal')
   $('#lrCode').click()
   if(files.size!==$('#lrFile').options.length)failures.push(id+' unreachable file')
  }
  return {failures,steps}
 })
 assert.deepEqual(report.failures,[])
 assert.deepEqual(requests,course.map((_,i)=>String(i+1).padStart(2,'0')))
 await page.selectOption('#lrFile','roles/site/templates/nginx.conf.j2')
 await page.keyboard.press('ArrowDown')
 assert.equal(await dialog.locator('[aria-current] span').textContent(),'2')
 await page.keyboard.press('Escape')
 assert.ok(await dialog.isHidden())
 assert.equal(page.url(),address)
 await page.goto('https://lab.invalid/#show/03/4')
 await page.click('#docBash')
 assert.equal(requests.length,course.length)
 await page.click('#lrReveal')
 await page.locator('.lr-lines button').filter({hasText:'content: |'}).click()
 const line=page.locator('.lr-lines [aria-current] code')
 assert.equal((await line.textContent()).trim(),'content: |')
 if(dir)await page.screenshot({path:dir+'/reading-03.png'})
 await page.keyboard.press('End')
 assert.match(await page.locator('.lr-outcome dl').textContent(),/changed=0/)
 if(dir)await page.screenshot({path:dir+'/reading-runs.png'})
 await page.keyboard.press('ArrowLeft')
 await page.locator('.lr-script table').waitFor({timeout:2000})
 if(dir)await page.screenshot({path:dir+'/reading-bash.png'})
 await page.keyboard.press('ArrowLeft')
 assert.equal((await line.textContent()).trim(),'content: |')
 const original=page.viewportSize()
 await page.setViewportSize({width:320,height:680})
 await page.waitForFunction(()=>{
  const line=document.querySelector('.lr-lines [aria-current]'),box=line.parentNode.getBoundingClientRect()
  const b=line.getBoundingClientRect()
  return b.top>=box.top-1&&b.bottom<=box.bottom+1
 },null,{timeout:2000})
 assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await page.click('#lrClose')
 await page.setViewportSize(original)
 console.log(report.steps,'lines on screen, Bash summaries, gated solutions and keyboard navigation')
}
