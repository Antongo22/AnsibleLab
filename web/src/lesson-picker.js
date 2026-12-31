import {ArrowRight,Search,X} from 'lucide'

// Use the same numbers as the exercise list, independent of the order of theory topics.
const terms={
 '01':'localhost, debug, msg',
 '02':'copy, dest, mode',
 '03':'vars, file, content',
 '04':'lineinfile, regexp, diff',
 '05':'loop, item, when',
 '06':'template, for, if',
 '07':'command, stdout, assert',
 '08':'notify, handlers',
 '09':'roles, defaults, tasks',
 '10':'hosts, blue, green, ключи SSH, ssh-keygen',
 '11':'group_vars, host_vars, weight',
 '12':'root, owner, group',
 '13':'template, flush_handlers, uri',
 '14':'block, rescue, always',
 '15':'serial, roles, uri'
}

export function setupLessonPicker({root,icon,esc,course,num,choose}){
 const dialog=document.createElement('dialog')
 dialog.id='docPicker'
 dialog.setAttribute('aria-labelledby','docPickerTitle')
 dialog.innerHTML=`
  <div class="modalHead"><h2 id="docPickerTitle">Презентации уроков</h2>
   <button class="d-compact" aria-label="Закрыть список уроков">${icon(X,18)}</button>
  </div>
  <label>${icon(Search,18)}<input type="search" aria-label="Найти урок" placeholder="Номер, название или термин" autocomplete="off" autofocus></label>
  <div class="picker-list">${course.map(([title],index)=>{
   const id=num(index+1)
   return `<button data-open-lesson="${id}"><span>Урок ${id}</span><b>${esc(title)}</b>
    <small>${esc(terms[id])}</small>${icon(ArrowRight,16)}</button>`
  }).join('')}</div>
  <p role="status" hidden>Ничего не найдено. Попробуй номер урока или другое слово.</p>`
 root.append(dialog)
 const input=dialog.querySelector('input'),list=dialog.querySelector('.picker-list')
 const rows=Array.from(list.children)
 const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim()
 const close=()=>{if(dialog.open)dialog.close()}
 dialog.querySelector('.modalHead button').onclick=close
 for(const row of rows)row.onclick=()=>{
  close()
  choose(row.dataset.openLesson)
 }
 function filter(){
  const query=normalize(input.value)
  const words=query.split(/\s+/)
  for(const row of rows){
   const text=normalize(row.textContent)
   row.hidden=/^\d+$/.test(query)?+row.dataset.openLesson!==+query:!words.every(word=>text.includes(word))
  }
  dialog.querySelector('p').hidden=rows.some(row=>!row.hidden)
  list.scrollTop=0
 }
 input.oninput=filter
 function open(id){
  input.value=''
  filter()
  for(const row of rows)row.setAttribute('aria-current',row.dataset.openLesson===id?'page':'false')
  dialog.showModal()
  input.focus()
  list.querySelector('[aria-current=page]')?.scrollIntoView?.({block:'center'})
 }
 function key(e){
  if(!dialog.open)return false
  const visible=rows.filter(row=>!row.hidden)
  if(e.key==='Escape')close()
  else if(e.key==='Enter'&&e.target===input)visible[0]?.click()
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   const index=visible.indexOf(e.target)
   const next=e.key==='ArrowDown'?Math.min(index+1,visible.length-1):index-1
   const target=visible[next]||input
   target.focus()
  }else return true
  e.preventDefault()
  e.stopImmediatePropagation()
  return true
 }
 return {open,close,key}
}
