import {Check,ChevronDown,FileCode2,FolderOpen,LockKeyhole} from 'lucide'

export function setupEditorFiles({icon,esc,select}){
 const picker=document.getElementById('filePicker')
 const menu=document.getElementById('fileMenu')
 const tabs=document.getElementById('fileTabs')

 // Fit whole tabs around the selection. Only the active tab may need
 // to shorten its label. The menu always has the complete paths.
 function fit(){
  const buttons=Array.from(tabs.children)
  const active=buttons.findIndex(b=>b.classList.contains('active'))
  if(active<0)return
  // Keep the visible group stable when another tab in it is selected.
  const start=buttons.findIndex(b=>!b.hidden)
  for(const b of buttons)b.hidden=false
  tabs.classList.remove('compact')
  if(tabs.scrollWidth<=tabs.clientWidth)return
  tabs.classList.add('compact')
  if(tabs.scrollWidth<=tabs.clientWidth)return
  const widths=buttons.map(b=>b.getBoundingClientRect().width)
  let left=tabs.getBoundingClientRect().width-widths[active]
  let first=active,last=active
  while(first>start&&widths[first-1]<=left)left-=widths[--first]
  while(last<buttons.length-1&&widths[last+1]<=left)left-=widths[++last]
  while(first>0&&widths[first-1]<=left)left-=widths[--first]
  buttons.forEach((b,i)=>b.hidden=i<first||i>last)
 }
 if(window.ResizeObserver)new ResizeObserver(fit).observe(tabs)
 else window.addEventListener('resize',fit)
 document.fonts?.ready.then(fit)

 function dismiss(restore=true){
  if(menu.hidden)return false
  menu.hidden=true
  picker.setAttribute('aria-expanded','false')
  if(restore)picker.focus({preventScroll:true})
  return true
 }
 function open(){
  menu.hidden=false
  picker.setAttribute('aria-expanded','true')
  menu.querySelector('[aria-current=true]').focus()
 }
 picker.onclick=()=>{if(!dismiss())open()}
 picker.onkeydown=e=>{
  if(e.key==='ArrowDown'){e.preventDefault();open()}
 }
 menu.onkeydown=e=>{
  const items=Array.from(menu.children)
  const i=items.indexOf(e.target)
  const next={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1}[e.key]
  if(items[next]){e.preventDefault();items[next].focus()}
 }
 function outside(e){
  if(!menu.hidden&&!picker.contains(e.target)&&!menu.contains(e.target))dismiss(false)
 }
 document.addEventListener('pointerdown',outside)
 document.addEventListener('focusin',outside)

 function setFiles(editable,references){
  dismiss(false)
  const names=[...editable,...Object.keys(references)]
  picker.hidden=names.length<2
  picker.setAttribute('aria-label','Все файлы задания ('+names.length+')')
  picker.innerHTML=icon(FolderOpen,17)+'<span>Файлы</span><b>'+names.length+'</b>'+icon(ChevronDown,14)
  function button(path,short){
   const label=short?path.replace(/^roles\/[^/]+\//,''):path
   const base=label.lastIndexOf('/')+1
   const folder=base?`<span class="file-dir">${esc(label.slice(0,base))}</span><wbr>`:''
   const locked=Object.hasOwn(references,path)
   const attrs=locked?'class="reference" aria-description="Только чтение"':''
   return `<button title="${esc(path)}" aria-label="${esc(path)}" ${attrs}>${icon(locked?LockKeyhole:FileCode2,locked?14:16)}<span>${folder}${esc(label.slice(base))}</span>${short?'':icon(Check,16)}</button>`
  }
  tabs.innerHTML=names.map(name=>button(name,true)).join('')
  menu.innerHTML=names.map(name=>button(name,false)).join('')
  names.forEach((name,i)=>{
   tabs.children[i].onclick=()=>select(name)
   menu.children[i].onclick=()=>{dismiss();select(name)}
  })
 }
 function activate(name){
  for(const [i,tab] of Array.from(tabs.children).entries()){
   const current=tab.title===name
   tab.classList.toggle('active',current)
   tab.setAttribute('aria-current',current)
   menu.children[i].setAttribute('aria-current',current)
  }
  fit()
 }
 return {setFiles,activate,dismiss}
}
