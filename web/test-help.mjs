import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {explainSelection} from './src/editor-lookup.js'
import {ansibleHelp} from './src/help-ansible.js'
import {expressionHelp} from './src/help-expressions.js'
import {commandHelp,configHelp,nginxHelp,serviceHelp,yamlHelp} from './src/help-formats.js'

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
 [commandHelp,'main.yml','  ansible.builtin.command: ']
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
