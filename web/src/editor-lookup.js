import {ansibleHelp} from './help-ansible.js'
import {expressionHelp} from './help-expressions.js'
import {commandHelp,configHelp,nginxHelp,serviceHelp,yamlHelp} from './help-formats.js'
import {inventoryHelp,composeHelp} from './help-inventory.js'

const modules=new Map(Object.keys(ansibleHelp)
 .filter(key=>key.split('.').length===3)
 .flatMap(key=>[[key,key],[key.split('.').at(-1),key]]))
const fields=new Set('stdout stdout_lines stderr rc status content changed failed skipped results attempts exists pw_name'.split(' '))
const delimiters=new Map(['{{ }}','{% %}','{# #}'].flatMap(pair=>pair.split(' ').map(mark=>[mark,pair])))

function lookup(table,title,kind){
 if(!Object.hasOwn(table,title))return null
 const [definition,explanation,example]=table[title]
 return {title,kind,definition,explanation,example}
}

function expression(key){
 const kind=key==='localhost'||key==='web'?'Инвентарь Ansible':
  key.startsWith('ansible_')||key.startsWith('inventory_')?'Переменные Ansible':'Переменные и выражения · Jinja2'
 return lookup(expressionHelp,key,kind)
}

function config(key){
 const option=key.replace(/^(\w+)\s*=$/,'$1').toLowerCase()
 const title=Object.keys(configHelp).find(k=>k.toLowerCase()===option||k==='['+option+']')
 return lookup(configHelp,title,'ansible.cfg · INI')
}

// Offsets refer to one line, including any indentation selected with the key.
export function explainSelection(file,line,from,to){
 const raw=line.slice(from,to)
 let key=raw.trim()
 if(!key||key.length>100||/[\r\n]/.test(key))return null
 const start=from+raw.indexOf(key)
 const before=line.slice(0,start),after=line.slice(start+key.length)
 if((/\w$/.test(before)&&/^\w/.test(key))||(/\w$/.test(key)&&/^\w/.test(after)))return null

 if(file.endsWith('.cfg')){
  // Show the actual project setting when selecting its value, rather than a diff example.
  const setting=line.match(/^\s*(inventory|callback_plugins|callbacks_enabled|retry_files_enabled|host_key_checking|pipelining)\s*=\s*(.+?)\s*$/)
  if(setting&&key===setting[2])return config(setting[1])
  return config(key)
 }

 const template=file.endsWith('.j2')
 if(!template)key=key.replace(/^-\s+/,'').replace(/^([\w.]+)\s*:$/,'$1')
 if(file==='compose.yaml'){
  if(['&node','*node','<<','<<:','<<: *node','node'].includes(key))key='x-node'
  if(key==='LAB_PUBLIC_KEY')key='environment'
  if(/^\s*-\s*["']?127\.0\.0\.1::/.test(line)&&/\d/.test(key))key='ports'
  if(/^\s*image:/.test(line)&&key==='local')key='image'
  return lookup(composeHelp,key,'Docker Compose')||lookup(yamlHelp,key,'YAML')
 }
 if(file==='inventory.yml'||file==='.state/hosts.yml'){
  const item=lookup(inventoryHelp,key,'Инвентарь Ansible')
  if(item)return item
  const field=line.match(/^\s*(ansible_connection|ansible_host|ansible_user|ansible_port|http_port)\s*:\s*(.+?)\s*$/)
  if(field&&key===field[2])return expression(field[1])
 }else if(!template){
  const target=key.match(/^hosts:\s*(web|localhost|blue|green|all)$/)
  if(target)key=target[1]
  if((target||/\bhosts:\s*$/.test(before))&&(key==='blue'||key==='green'))return lookup(inventoryHelp,key,'Инвентарь Ansible')
 }
 if(delimiters.has(key))return expression(delimiters.get(key))
 const wrapped=key.match(/^{{\s*(.*?)\s*}}$/)
 if(wrapped)key=wrapped[1]
 else if(key.startsWith('{%')&&key.endsWith('%}'))return expression('{% %}')
 else if(key.startsWith('{#')&&key.endsWith('#}'))return expression('{# #}')

 // The same punctuation has different meanings in a block scalar, a filter and a template.
 if(!template&&/^[|>]-?$/.test(key)&&/:\s*$/.test(before))return lookup(yamlHelp,key,'YAML')
 const inJinja=wrapped||/({{|{%)[^{}]*$/.test(before)
 if(!inJinja&&file.endsWith('.conf.j2')){
  if(key==='status'&&before.endsWith('/'))key='/status'
  if((key==='plain'&&before.endsWith('text/'))||(key==='text'&&after.startsWith('/plain')))key='text/plain'
  return lookup(nginxHelp,key,'Nginx')
 }
 if(!inJinja&&file.endsWith('.html.j2'))return lookup(nginxHelp,key.replace(/^<\/?h1>$/,'h1'),'HTML')
 if(!inJinja&&file.endsWith('service.j2')&&/^\s*=/.test(after))return lookup(serviceHelp,key,'Шаблон service.j2')
 if(!template&&/^(['"]).+\1$/.test(key))key=key.slice(1,-1)

 // Double-click may select just one part of a qualified name or a result field.
 if(key==='builtin'||(key==='ansible'&&after.startsWith('.builtin')))key='ansible.builtin'
 if((key==='community'&&after.startsWith('.general.ini_file'))||(key==='general'&&before.endsWith('community.')))key='community.general.ini_file'
 if(modules.has(key))return lookup(ansibleHelp,modules.get(key),'Модуль Ansible')
 if(key==='ansible.builtin')return lookup(ansibleHelp,key,'Коллекция Ansible')

 const parent=before.match(/\b(item|loop)\.$/)?.[1]
 if(parent&&Object.hasOwn(expressionHelp,parent+'.'+key))key=parent+'.'+key
 if(key==='name'&&/\{\s*$/.test(before)&&/\bport:/.test(after))key='item.name'
 if(/ansible_facts\[['"]$/.test(before)||before.endsWith('ansible_facts.'))key='ansible_facts.'+key
 key=key.replace(/^ansible_facts(?:\.(\w+)|\[['"](\w+)['"]\])$/,(_,dot,index)=>`ansible_facts['${dot||index}']`)
 const field=key.split('.').at(-1)
 if(fields.has(field)&&(before.endsWith('.')||/^\w+(\.\w+)+$/.test(key)))return lookup(ansibleHelp,field,'Поле результата Ansible')
 if(!template&&/^\s*(-\s*)?(ansible\.builtin\.)?(command|validate):\s+/.test(before)){
  if(before.endsWith('-')||before.endsWith('%'))key=before.at(-1)+key
  const command=lookup(commandHelp,key,'Команда Linux')
  if(command)return command
 }
 return expression(key)||lookup(ansibleHelp,key,'Ansible')||
  (!template&&lookup(yamlHelp,key.toLowerCase(),'YAML'))||
  (wrapped?expression('{{ }}'):null)
}
