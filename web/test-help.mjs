import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {explainSelection} from './src/editor-lookup.js'
import {ansibleHelp} from './src/help-ansible.js'
import {expressionHelp} from './src/help-expressions.js'
import {commandHelp,configHelp,nginxHelp,serviceHelp,yamlHelp} from './src/help-formats.js'
import {inventoryHelp,composeHelp} from './src/help-inventory.js'

function select(line,part,file='main.yml'){
 const pos=line.indexOf(part)
 assert.notEqual(pos,-1,part)
 return explainSelection(file,line,pos,pos+part.length)
}

// Check the whole dictionary through the same entry point as the editor.
let count=0
for(const [data,file,prefix='',suffix=''] of [
 [ansibleHelp,'main.yml'],[expressionHelp,'banner.j2'],[yamlHelp,'main.yml','value: '],
 [configHelp,'ansible.cfg'],[nginxHelp,'nginx.conf.j2'],[serviceHelp,'service.j2','','=demo'],
 [commandHelp,'main.yml','  ansible.builtin.command: '],
 [inventoryHelp,'.state/hosts.yml'],[composeHelp,'compose.yaml']
]){
 for(const [key,values] of Object.entries(data)){
  const line=prefix+key+suffix
  const result=explainSelection(key==='h1'?'index.html.j2':file,line,prefix.length,prefix.length+key.length)
  assert.equal(result?.title,key,file+' '+key)
  assert.deepEqual([result.definition,result.explanation,result.example],values)
  assert.ok(values.every(value=>typeof value==='string'&&value.trim()),key)
  assert.ok(result.example.trimEnd().split('\n').length<=4,key)
  count++
 }
}

for(const [line,part,title,file] of [
 ['  - ansible.builtin.debug:','  - ansible.builtin.debug:','ansible.builtin.debug'],
 ['  ansible.builtin.debug:','debug','ansible.builtin.debug'],
 ['  ansible.builtin.debug:','builtin','ansible.builtin'],
 ['  msg: "ok"','msg: ','msg'],
 ['  msg: "{{ inventory_hostname }}"','{{ inventory_hostname }}','inventory_hostname'],
 ['  msg: "{{ item.name }}"','name','item.name'],
 ['  msg: "{{ item.port | string }}"','port','item.port'],
 ['  msg: "{{ item.port | string }}"','{{ item.port | string }}','{{ }}'],
 ['  msg: "{{ item.port | string }}"','{{','{{ }}'],
 ['  msg: "{{ loop.index }}"','index','loop.index'],
 ['when: item.enabled','enabled','item.enabled'],
 ['when: ready is not defined','is not defined','is not defined'],
 ['until: reply.content | trim == version','reply.content','content'],
 ['failed_when: nginx_process.rc not in [0, 1]','rc','rc'],
 ['kernel.stdout == ansible_facts["system"]','kernel.stdout','stdout'],
 ["{{ ansible_facts['kernel'] }}",'kernel',"ansible_facts['kernel']"],
 ['register: kernel','kernel','kernel'],
 ['  validate: /usr/sbin/nginx -t -c %s','%s','%s'],
 ['[defaults]','defaults','[defaults]','ansible.cfg'],
 ['forks = 2','forks =','forks','ansible.cfg'],
 ['always = true','true','True','ansible.cfg'],
 ['location = /status {','status','/status','templates/nginx.conf.j2'],
 ['return 200 "{{ release }}";','release','release','nginx.conf.j2'],
 ['<h1>{{ release }}</h1>','</h1>','h1','index.html.j2']
])assert.equal(select(line,part,file)?.title,title,line)

assert.notEqual(select('always:','always').definition,select('always = False','always','ansible.cfg').definition)
assert.notEqual(select('msg: |','|').definition,select('when: names | length > 0','|').definition)
assert.notEqual(select('debug:','debug').definition,select('debug=off','debug','service.j2').definition)
assert.notEqual(select('  hosts: web','hosts').definition,select('  hosts:','hosts','inventory.yml').definition)
assert.notEqual(select('  name: test','name').definition,select('name: test','name','compose.yaml').definition)
for(const name of ['blue','green']){
 const line='    '+name+':'
 assert.match(select(line,name,'.state/hosts.yml').example,new RegExp(name+' --list-hosts'))
 assert.match(select(line,name,'compose.yaml').explanation,/\.state\/hosts\.yml/)
}
for(const part of ['web','hosts: web']){
 const card=select('  hosts: web',part)
 assert.match(card.definition,/blue и green/)
 assert.match(card.explanation,/-i \.state\/hosts\.yml.*--limit web/)
}
for(const [file,line,part,title] of [
 ['.state/hosts.yml','      ansible_port: 51026','51026','ansible_port'],
 ['.state/hosts.yml','      http_port: 51028','51028','http_port'],
 ['.state/hosts.yml','    ansible_host: 127.0.0.1','127.0.0.1','ansible_host'],
 ['inventory.yml','  ansible_connection: local','local','ansible_connection'],
 ['ansible.cfg','inventory = ./inventory.yml','./inventory.yml','inventory'],
 ['ansible.cfg','pipelining = True','True','pipelining'],
 ['compose.yaml','    <<: *node','*node','x-node'],
 ['compose.yaml','    - "127.0.0.1::22"','22','ports'],
 ['compose.yaml','    - "127.0.0.1::8080"','8080','ports'],
 ['compose.yaml','  image: ith-ansible-node:local','local','image']
])assert.equal(select(line,part,file)?.title,title,line)

// Check the public reference files only. The generated inventory stays on the learner's machine.
for(const file of ['inventory.yml','compose.yaml','ansible.cfg']){
 for(const line of readFileSync('../'+file,'utf8').split('\n')){
  const key=line.match(/^\s*([\w-]+|<<|\[\w+\])\s*(?=[:=]|$)/)?.[1]
  if(key&&key!=='-')assert.ok(select(line,key,file),file+' '+key)
 }
}
for(const [line,part] of [['ghosts:','hosts'],['msg_text','msg'],['unknown','unknown'],['',''],['msg:\n  value','msg:\n  value'],['__proto__','__proto__'],['constructor','constructor']]){
 assert.equal(select(line,part),null,line)
}

// Only public fixtures. The answers are never imported by the browser bundle.
const keys=new Set()
for(const root of ['../starters','../solutions']){
 for(const file of readdirSync(root,{recursive:true}).filter(name=>name.endsWith('.yml'))){
  for(const line of readFileSync(root+'/'+file,'utf8').split('\n')){
   if(line.trimStart().startsWith('#'))continue
   for(const match of line.matchAll(/(?:^\s*(?:-\s+)?|[{,]\s*)([\w.]+):(?=\s|$)/g)){
    assert.ok(select(line,match[1],file),file+' '+match[1])
    keys.add(match[1])
   }
  }
 }
}
console.log(count,'editor help cards,',keys.size,'course YAML keys and contextual selections')
