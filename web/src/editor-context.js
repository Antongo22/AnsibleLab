import {ArrowRight,ChevronRight,CornerUpLeft,LockKeyhole,Monitor,RefreshCw,Server} from 'lucide'

// The launcher always supplies an inventory and --limit. Show that input
// separately from whatever host pattern the student is writing in the play.
export function setupEditorContext({icon,select,refresh}){
 const $=id=>document.getElementById(id)
 const open=$('openInventory'),back=$('backToWork'),reload=$('refreshInventory')
 reload.innerHTML=icon(RefreshCw,14)
 reload.onclick=async()=>{
  reload.disabled=true
  try{await refresh()}finally{reload.disabled=false}
 }
 let lastWork
 return function show(name,lab,lesson){
  const files=lab.references,reference=files[name]
  const remote=lesson>=10
  const path=remote?'.state/hosts.yml':'inventory.yml'
  const inventory=files[path]
  const args='-i '+path+' --limit '+(remote?'web':'localhost')
  const config=!reference&&name==='ansible.cfg'
  $('configBar').hidden=!config
  $('refBar').hidden=!reference
  open.hidden=!!reference||!inventory||config
  $('reset').hidden=!!reference
  $('saved').hidden=!!reference
  if(!reference){
   lastWork=name
   if(open.hidden)return
   const target=remote?'Группа <b>web</b>'+icon(ArrowRight,14)+'<b>blue, green</b>':'<b>localhost</b>'
   const mode=remote?(inventory.preview?'До запуска':'SSH'):'Локально'
   open.innerHTML=icon(remote?Server:Monitor,15)+target+'<span class="target-mode">'+mode+'</span>'+
    '<span class="inventory-link">'+path+icon(ChevronRight,15)+'</span>'
   open.title='Открыть список узлов. При запуске используется '+args
   open.onclick=()=>select(path)
   return
  }
  const isInventory=name===path
  const label=reference.preview?'Пример · только чтение':'Только чтение'
  $('refBar').classList.toggle('preview',!!reference.preview)
  $('refMode').innerHTML=icon(LockKeyhole,14)+label
  $('refDescription').textContent=reference.description
  $('targetArgs').hidden=!isInventory
  $('refArgs').textContent=isInventory?args:''
  reload.hidden=!remote||!isInventory
  back.innerHTML=icon(CornerUpLeft,14)+'<span></span>'
  back.querySelector('span').textContent=lastWork.split('/').pop()
  back.title='Вернуться к '+lastWork
  back.onclick=()=>select(lastWork)
 }
}
