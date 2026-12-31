import {parseDocument,LineCounter,isMap,isSeq} from 'yaml'

// Only the current editor buffers and the public inventory participate in the preview.
// Never run Jinja, a lookup, a command or a playbook to answer a hover.
const get=(map,key)=>isMap(map)?map.get(key,true):undefined
const find=(map,key)=>isMap(map)?map.items.find(pair=>pair.key?.value===key):undefined
const list=node=>isSeq(node)?node.items:[]
const contains=(node,pos)=>!!node?.range&&node.range[0]<=pos&&pos<node.range[1]
const field=(value,key)=>value!=null&&Object.hasOwn(value,key)?value[key]:undefined
const parts=name=>name.replace(/\[['"](\w+)['"]\]/g,'.$1').split('.')
const words=/[A-Za-z_]\w*(?:(?:\.\w+)|(?:\[['"]\w+['"]\]))*/g
const special=/^(?:true|false|none|null|and|or|not|is|in|defined|undefined|for|if|else|endif|endfor|elif|set)$/i
const conditions=['when','until','failed_when','changed_when','that','var']
const factKey=task=>get(task,'ansible.builtin.set_fact')||get(task,'set_fact')

function read(text,file){
 const lines=new LineCounter()
 const doc=parseDocument(text,{version:'1.1',lineCounter:lines,logLevel:'error'})
 if(doc.errors.length||doc.warnings.length)throw new Error(file)
 return {root:doc.contents,
  value:node=>node?.toJS(doc,{maxAliasCount:0}),
  source:(node,kind)=>({file,kind,line:lines.linePos(node?.range?.[0]??0).line})}
}

function token(text,pos,side){
 const start=text.lastIndexOf('\n',pos-1)+1
 const line=text.slice(start).split('\n',1)[0]
 const point=pos-start-(side<0?1:0)
 for(const match of line.matchAll(words)){
  const name=match[0],from=start+match.index
  if(point<match.index||point>=match.index+name.length)continue
  const prefix=line.slice(0,match.index)
  const open=Math.max(prefix.lastIndexOf('{{'),prefix.lastIndexOf('{%'))
  const jinja=open>Math.max(prefix.lastIndexOf('}}'),prefix.lastIndexOf('%}'))
  const expr=jinja?prefix.slice(open+2):prefix
  if(special.test(name)||/\|\s*$/.test(prefix)||/^\s*#/.test(line)||/^\s*\(/.test(line.slice(match.index+name.length)))return
  if(/['"]/.test(expr.replace(/'[^']*'|"[^"]*"/g,''))&&jinja)return
  return {name,from,to:from+name.length,jinja,prefix}
 }
}

// Locate the task enclosing the token, including tasks inside block/rescue/always.
function tasksIn(parent,keys=['pre_tasks','tasks','post_tasks','handlers']){
 return keys.flatMap(k=>list(get(parent,k))).flatMap(task=>[task,...tasksIn(task,['block','rescue','always'])])
}
function expression(task,pos){
 if(conditions.some(k=>contains(get(task,k),pos)))return true
 return isMap(task)&&task.items.some(({key,value})=>
  /^(?:ansible\.builtin\.)?(?:debug|assert)$/.test(key?.value)&&conditions.some(k=>contains(get(value,k),pos)))
}
function binding(text,pos,base){
 const loops=[]
 for(const m of text.matchAll(/{%-?\s*(?:for\s+(\w+)\s+in\s+([\w.]+)|endfor)\s*-?%}/g)){
  if(m.index>pos)break
  if(m[1])loops.push({name:m[1],collection:m[2],line:text.slice(0,m.index).split('\n').length})
  else loops.pop()
 }
 return loops.findLast(loop=>loop.name===base)
}
function selectHosts(pattern,hosts,group){
 const targets=Array.isArray(pattern)?pattern:[pattern]
 if(targets.some(t=>typeof t!=='string'||/[{}!&*\[\]]/.test(t)))return []
 const names=targets.flatMap(t=>t.split(/[:,]/).map(s=>s.trim()))
 return hosts.filter(h=>names.includes('all')||names.includes(group)||names.includes(h))
}

function inspect(ctx,file,text,hit){
 const {lesson,files,references,params={},observations={}}=ctx
 const remote=Number(lesson)>=10,inventory=remote?'.state/hosts.yml':'inventory.yml'
 const group=remote?'web':'all'
 const docs=new Map()
 function load(name){
  if(!docs.has(name)){
   const content=field(files,name)??field(references,name)?.text
   if(content==null)return
   docs.set(name,read(content,name))
  }
  return docs.get(name)
 }
 const template=file.endsWith('.j2'),playbook=load('main.yml'),inv=load(inventory)
 const {name,from}=hit,primary=parts(name)[0]
 const current=template?null:load(file)
 const plays=list(playbook.root)
 const play=file==='main.yml'?plays.find(p=>contains(p,from)):plays[0]
 if(!play||!inv)return
 const roles=list(get(play,'roles'))
 const roleName=node=>get(node,'role')?.value??node.value
 const folder=file.match(/^roles\/([^/]+)\//)?.[1]
 const roleCall=roles.find(node=>folder?roleName(node)===folder:file==='main.yml'&&contains(node,from))
 const role=folder||roleCall&&roleName(roleCall)
 // Template variables belong to the rendering task. Its line numbers refer to
 // the playbook (or tasks/main.yml), not to the location inside the .j2 file.
 const taskDoc=template?(folder?load('roles/'+folder+'/tasks/main.yml'):playbook):current
 const tasks=folder?list(taskDoc?.root):taskDoc===playbook?tasksIn(play):[]
 const enclosing=template?tasks.filter(t=>{
  const action=get(t,'ansible.builtin.template')||get(t,'template')
  const src=get(action,'src')?.value
  return src&&(file===src||file.endsWith('/'+src))
 }):tasks.filter(t=>contains(t,from))
 const task=enclosing.at(-1)
 const groupData=get(inv.root,group),nodes=get(groupData,'hosts')
 const hosts=selectHosts(playbook.value(get(play,'hosts')),isMap(nodes)?nodes.items.map(p=>p.key.value):[],group)
 const isInventory=file===inventory
 const isVars=/^(?:group_vars|host_vars|roles\/[^/]+\/(?:defaults|vars))\//.test(file)
 const loop=template&&binding(text,from,primary)
 const maps=[file==='main.yml'?get(play,'vars'):null,...enclosing.map(t=>get(t,'vars')),factKey(task),isVars?current.root:null]
 if(file==='main.yml')for(const call of roles){
  maps.push(get(call,'vars'))
  if(!['role','vars','name','tags','when'].includes(primary))maps.push(call)
 }
 if(isInventory)maps.push(get(groupData,'vars'),...hosts.map(h=>get(nodes,h)))
 const declaration=maps.some(m=>contains(find(m,primary)?.key,from))||contains(get(task,'register'),from)
 if(!hit.jinja&&!declaration&&(!expression(task,from)||/['"]/.test(hit.prefix.replace(/'[^']*'|"[^"]*"/g,''))))return
 if(!hosts.length)return {rows:[],note:'Не удалось сопоставить hosts со списком узлов этого урока. Проверь группу и имя узла.'}
 const notes=[]
 if(role&&!roleCall)notes.push('Роль '+role+' ещё не подключена в main.yml. Ниже показаны значения при её подключении.')
 const rows=hosts.map(host=>{
  function resolve(key){
   const candidates=[]
   function add(doc,map,kind){
    const pair=find(map,key)
    if(pair)candidates.push({source:doc.source(pair.key,kind),value:doc.value(pair.value)})
   }
   function fileVars(path,kind){
    const d=load(path)
    if(d)add(d,d.root,kind)
   }
   function runtime(doc,node,kind,properties=[]){
    const trace=field(observations,host)
    const result={source:doc.source(node,kind),dynamic:true,trace,properties}
    candidates.push(result)
   }
   if(key==='inventory_hostname'||key==='inventory_hostname_short'){
    return {source:inv.source(find(nodes,host)?.key,'Имя узла в inventory'),value:host}
   }
   if(key==='lab_dir'){
    return {source:{kind:'Тренажёр · tools/lab.py · параметр -e'},value:'sandbox/work/'+lesson,
     detail:'Путь от корня проекта. При запуске тренажёр передаёт полный путь, для проверки создаёт временную папку.'}
   }
   const roleNames=role?[role]:roles.map(roleName)
   for(const r of roleNames)fileVars('roles/'+r+'/defaults/main.yml','По умолчанию в роли '+r)
   add(inv,get(groupData,'vars'),'Группа '+group+' в inventory')
   fileVars('group_vars/all.yml','Все узлы')
   if(group!=='all')fileVars('group_vars/'+group+'.yml','Группа '+group)
   add(inv,get(nodes,host),'Узел '+host+' в inventory')
   fileVars('host_vars/'+host+'.yml','Только для '+host)
   const gather=get(play,'gather_facts')
   if(key==='ansible_facts'&&gather?.value!==false)runtime(playbook,gather||play,'Сбор фактов')
   add(playbook,get(play,'vars'),'Переменные плейбука · vars')
   for(const r of roleNames)fileVars('roles/'+r+'/vars/main.yml','Переменные роли '+r)
   for(const t of enclosing)add(taskDoc,get(t,'vars'),'Переменные задачи · vars')
   if(task){
    const setters=[]
    for(const t of tasks){
     if(t.range[0]>task.range[0])break
     const reg=get(t,'register')
     if(reg?.value===key&&(t!==task||!template&&(contains(reg,from)||['until','failed_when','changed_when'].some(k=>contains(get(task,k),from))))){
      setters.push({node:reg,kind:'Результат задачи · register'})
     }
     const setter=find(factKey(t),key)
     if(setter)setters.push({node:setter.key,kind:'Значение из set_fact',value:taskDoc.value(setter.value)})
    }
    if(setters.length){
     const first=setters[0]
     runtime(taskDoc,first.node,first.kind,setters)
    }
   }
   if(roleCall){
    add(playbook,get(roleCall,'vars'),'Параметр роли '+role)
    if(!['role','vars','name','tags','when'].includes(key))add(playbook,roleCall,'Параметр роли '+role)
   }
   if(Object.hasOwn(params,key)){
    const d=read(params[key],'параметрах запуска')
    candidates.push({value:d.value(d.root)??null,source:{kind:'Параметры запуска · -e'}})
   }
   const result=candidates.at(-1)
   if(result&&candidates.length>1)result.previous=candidates.at(-2)
   return result
  }

  function variable(path,depth=0){
   const [key,...fields]=parts(path)
   const result=resolve(key)
   if(!result)return {missing:true}
   if(result.dynamic){
    let value=field(result.trace,[key,...fields].join('.'))
    if(!fields.length&&value===undefined&&result.trace){
     const known=Object.entries(result.trace).filter(([k])=>k.startsWith(key+'.'))
     if(known.length){
      value=Object.fromEntries(known.map(([k,v])=>[k.slice(key.length+1),v]))
      result.detail='Показаны только поля, которые сохраняет тренажёр.'
     }
    }
    result.observed=value!==undefined
    result.value=value
    const alternatives=result.properties.filter(s=>s.value!==undefined)
    if(alternatives.length>1){
     const setter=alternatives.find(s=>s.value===value)
     if(setter)result.source=taskDoc.source(setter.node,setter.kind)
     else result.detail='Ветвь выбирается при выполнении. '+alternatives.map(s=>'Строка '+current.source(s.node).line+' → '+String(s.value)).join(', ')+'.'
    }
    return result
   }
   for(const k of fields)result.value=field(result.value,k)
   if(typeof result.value==='string'&&/{[{%]/.test(result.value)){
    // Follow simple references only. Never present an unevaluated expression as its result.
    const ref=result.value.match(/^{{\s*([\w.]+)\s*}}$/)
    const other=ref&&depth<4?variable(ref[1],depth+1):null
    result.detail='В источнике записано '+result.value
    result.value=other?.value
    result.dynamic=other?.dynamic||!other||other.value===undefined
    result.observed=other?.observed
   }
   return result
  }

  const loopNode=get(task,'loop')
  const loopName=get(get(task,'loop_control'),'loop_var')?.value||'item'
  if(loop||loopNode&&primary===loopName){
   const collection=loop?.collection||loopNode?.value?.match?.(/^{{\s*([\w.]+)\s*}}$/)?.[1]
   const items=collection?variable(collection):{value:taskDoc.value(loopNode)}
   const source=loop?{file,line:loop.line,kind:'Цикл for · '+collection}:taskDoc.source(loopNode,'Цикл loop'+(collection?' · '+collection:''))
   if(!Array.isArray(items.value))return {host,source,dynamic:true}
   const condition=get(task,'when')?.value
   const values=items.value.map(item=>{
    const v=parts(name).slice(1).reduce(field,item)
    const skipped=condition===primary+'.enabled'&&item?.enabled===false
    return displayValue(v)+(skipped?' (пропуск)':'')
   })
   return {host,source,value:values.join(' → ')||'Пустой список',detail:'По порядку итераций.'}
  }
  const result=variable(name)
  if(result.value===undefined&&!result.dynamic){
   if(references[inventory]?.preview&&['ansible_port','http_port','ansible_host','ansible_user'].includes(primary)){
    result.source={file:inventory,kind:'Список узлов стенда'}
    result.detail='Подними стенд, чтобы увидеть настройки подключения.'
    result.dynamic=true
    result.missing=false
   }else result.missing=true
  }
  return {host,...result}
 })
 if(rows.some(r=>r.source?.kind==='Параметры запуска · -e'))notes.push('Параметр -e действует для «Запустить» и «План изменений». У проверки свои входные данные.')
 else if(rows.some(r=>r.source?.file?.startsWith('host_vars/')&&r.previous?.source.file?.startsWith('group_vars/')))notes.push('Значение узла имеет приоритет над значением группы. У остальных узлов сохраняется общее значение.')
 if(!notes.length&&references[inventory]?.preview)notes.push('До запуска стенда показан состав группы из учебного inventory.')
 return {rows,note:notes.join(' ')}
}

export function inspectVariable(ctx,file,pos,side=1){
 if(!ctx||file.endsWith('.cfg')||file==='compose.yaml'||file.startsWith('tools/'))return
 const text=field(ctx.files,file)??field(ctx.references,file)?.text
 const hit=text&&token(text,pos,side)
 if(!hit)return
 try{
  const result=inspect(ctx,file,text,hit)
  if(result)return {...hit,...result}
 }catch(error){
  if(hit.jinja)return {...hit,rows:[],note:'Проверь YAML в '+error.message+'. Пока он не разбирается, значения недоступны.'}
 }
}

export function displayValue(value){
 if(value===undefined)return 'Нет значения'
 if(typeof value==='string')return value||'""'
 return JSON.stringify(value)
}
