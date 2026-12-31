import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {inspectVariable} from './src/variable-source.js'
import {references} from './test-references.mjs'

function lesson(id,online=true){
 const root='../solutions/'+id
 const files=Object.fromEntries(readdirSync(root,{recursive:true}).filter(f=>/\.(j2|yml)$/.test(f))
  .map(f=>[f,readFileSync(root+'/'+f,'utf8')]))
 return {lesson:id,files,references:references(id,online),params:{}}
}
function hover(ctx,word,file='main.yml'){
 const pos=(ctx.files[file]??ctx.references[file].text).lastIndexOf(word)
 assert.ok(pos>=0,word)
 return inspectVariable(ctx,file,pos+word.length,-1)
}
const rows=(...args)=>hover(...args).rows
const values=(...args)=>rows(...args).map(r=>r.value)

const group='group_vars/web.yml',host='host_vars/green.yml'
const eleven=lesson('11',false)
assert.deepEqual(rows(eleven,'weight').map(r=>[r.host,r.value,r.source.file,r.source.line]),[
 ['blue',10,group,2],['green',30,host,1]])
assert.equal(rows(eleven,'weight')[1].previous.value,10)
assert.deepEqual(values(eleven,'region'),['classroom','classroom'])
eleven.files[host]='# пока пусто\n{}\n'
assert.deepEqual(values(eleven,'weight'),[10,10])
eleven.files[host]='# edited\nweight: 0\n'
assert.deepEqual(values(eleven,'weight',group),[10,0])
assert.equal(rows(eleven,'weight',host)[1].source.line,2)
eleven.files['main.yml']=eleven.files['main.yml'].replace('  tasks:', '  vars: {weight: 45}\n  tasks:')
assert.deepEqual(values(eleven,'weight'),[45,45])
eleven.params.weight='false'
assert.deepEqual(values(eleven,'weight'),[false,false])
eleven.files['main.yml']=eleven.files['main.yml'].replace('hosts: web','hosts: green')
assert.deepEqual(rows(eleven,'weight').map(r=>r.host),['green'])
eleven.files[host]='weight: ['
assert.ok(hover(eleven,'weight').note.includes(host))

const three=lesson('03')
assert.deepEqual(values(three,'release'),['v1'])
assert.equal(rows(three,'app_port')[0].source.line,7)
three.params.lab_dir='other'
assert.deepEqual(values(three,'lab_dir'),['sandbox/work/03'])
assert.equal(hover(three,'ansible.builtin.copy'),undefined)
three.files['main.yml']+=`          ID={{ missing }}
          NAME={{ 'literal' }}
          # {{ ignored }}
`
assert.ok(rows(three,'missing')[0].missing)
assert.equal(hover(three,'literal'),undefined)
assert.equal(hover(three,'ignored'),undefined)
assert.match(values(lesson('05'),'item.port')[0],/8000.*8025 \(пропуск\).*8080/)
assert.deepEqual(values(lesson('06'),'node','templates/service.j2'),['blue → green'])
const six=lesson('06')
six.files['main.yml']+='      vars:\n        release: v7\n'
assert.deepEqual(values(six,'release','templates/service.j2'),['v7'])
const seven=lesson('07')
assert.ok(rows(seven,'kernel.stdout')[0].dynamic)
seven.observations={localhost:{'kernel.stdout':'Linux','ansible_facts.system':'Linux'}}
assert.deepEqual(values(seven,"ansible_facts['system']"),['Linux'])
assert.deepEqual(values(seven,'kernel.stdout'),['Linux'])
const banner=lesson('09')
assert.equal(rows(banner,'title','roles/banner/templates/banner.j2')[0].source.file,'roles/banner/defaults/main.yml')
banner.files['main.yml']=banner.files['main.yml'].replace('- banner','- role: banner\n      title: Workshop')
assert.deepEqual(values(banner,'title','roles/banner/templates/banner.j2'),['Workshop'])
assert.deepEqual(values(banner,'title'),['Workshop'])
const ten=lesson('10')
assert.deepEqual(values(ten,'inventory_hostname'),['blue','green'])
assert.deepEqual(values(ten,'ansible_port','.state/hosts.yml'),[51001,51003])
assert.deepEqual(values(ten,'machine.stdout'),[undefined,undefined])
ten.observations={blue:{'machine.stdout':'blue'}}
assert.deepEqual(values(ten,'machine.stdout'),['blue',undefined])
assert.ok(rows(lesson('13'),'nginx_process.rc')[0].dynamic)
const fourteen=lesson('14')
assert.deepEqual(values(fourteen,'verdict'),[undefined,undefined])
fourteen.observations={blue:{verdict:'accepted'},green:{verdict:'rejected'}}
const verdicts=rows(fourteen,'verdict')
assert.notEqual(verdicts[0].source.line,verdicts[1].source.line)
const site=lesson('15')
assert.deepEqual(values(site,'release','roles/site/templates/index.html.j2'),['v1','v1'])
site.files['main.yml']='- hosts: web\n  tasks: []\n'
assert.match(hover(site,'release','roles/site/templates/index.html.j2').note,/не подключена/)
console.log('Variable origins, per-host precedence, loops, roles, run observations and invalid input')
