import './output.css'

// Use plain text nodes for every command and response, including HTML returned by curl.
function node(tag,cls,text){
 const el=document.createElement(tag)
 el.className=cls
 if(text!==undefined)el.textContent=text
 return el
}

// Keep the text copyable verbatim, but distinguish Ansible headings from data.
export function writeOutput(pre,text){
 const content=document.createDocumentFragment()
 for(const [i,line] of text.split('\n').entries()){
  if(i)content.append('\n')
  const heading=line.match(/^((?:PLAY|TASK|RUNNING HANDLER) .+?)( \*+)$/)
  if(heading)content.append(node('span','log-title',heading[1]),node('span','log-divider',heading[2]))
  else if(/^(?:fatal:|\[ERROR\]|✗)/.test(line))content.append(node('span','log-failure',line))
  else if(/^(?:changed:|skipping:)/.test(line))content.append(node('span','log-change',line))
  else content.append(line)
 }
 pre.replaceChildren(content)
}

function terminal(parent,steps){
 const bar=node('div','log-bar')
 const body=node('div','log-scroll')
 body.tabIndex=0
 body.setAttribute('role','region')
 body.setAttribute('aria-label','Команды и полный вывод')
 if(steps.length>1){
  const picker=node('select','log-jump')
  picker.setAttribute('aria-label','Перейти к команде')
  picker.add(new Option('К команде… ('+steps.length+')',''))
  for(const [i,step] of steps.entries())picker.add(new Option((i+1)+' · '+step.command,i))
  picker.onchange=()=>{
   if(!picker.value)return
   const dest=body.children[Number(picker.value)]
   body.scrollTop=dest.offsetTop
   body.focus({preventScroll:true})
   picker.value=''
  }
  bar.append(picker)
 }else bar.append(node('span','','Полный вывод'))
 for(const {command,output,label} of steps){
  const part=node('section','log-step')
  if(label)part.append(node('div','log-label',label))
  part.append(node('pre','log-command',command))
  if(output){
   const pre=node('pre','log-response')
   writeOutput(pre,output)
   part.append(pre)
  }
  body.append(part)
 }
 parent.append(bar,body)
 return {bar,body}
}

export function mountDemo(parent,steps,title){
 const {bar}=terminal(parent,steps)
 const button=node('button','log-expand','Развернуть вывод')
 button.onclick=()=>openOutput(steps,title)
 bar.append(button)
}

export function openOutput(steps,title){
 const dialog=node('dialog','')
 dialog.id='outputDialog'
 dialog.setAttribute('aria-labelledby','outputTitle')
 const head=node('div','modalHead')
 const heading=node('h2','','Полный вывод · '+title)
 heading.id='outputTitle'
 const close=node('button','d-compact','×')
 close.setAttribute('aria-label','Закрыть вывод')
 close.onclick=()=>dialog.close()
 head.append(heading,close)
 dialog.append(head)
 const {bar,body}=terminal(dialog,steps)
 if(steps.length===1)bar.firstChild.remove()
 const copy=node('button','log-expand','Скопировать журнал')
 copy.onclick=async()=>{
  try{
   await navigator.clipboard.writeText(steps.map(s=>[s.command,s.output].filter(Boolean).join('\n')).join('\n\n'))
   copy.textContent='Скопировано'
  }catch{
   window.getSelection().selectAllChildren(body)
   copy.textContent='Выделено для копирования'
  }
 }
 bar.append(copy)
 dialog.append(node('p','log-notice','Учебный запуск. Пути, порты и порядок ответов могут отличаться.'))
 dialog.onclose=()=>dialog.remove()
 document.getElementById('docs').append(dialog)
 dialog.showModal()
 body.focus({preventScroll:true})
}
