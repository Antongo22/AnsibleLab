import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {course} from './src/course.js'
import {recall,readLines} from './src/reading.js'
import {reviews} from './src/reading-review.js'
import {localReading} from './src/reading-local.js'
import {middleReading} from './src/reading-middle.js'
import {deployReading} from './src/reading-deploy.js'

const units={...localReading,...middleReading,...deployReading}
let total=0,files=0
function checkBash(source,label){
 // Parse only. In particular never run the SSH or server administration examples.
 const result=spawnSync('bash',['-n'],{input:source+'\n',encoding:'utf8'})
 assert.equal(result.status,0,label+' '+result.stderr)
}
for(const [i] of course.entries()){
 const id=String(i+1).padStart(2,'0'),unit=units[id]
 assert.ok(unit?.goal&&unit.bash&&unit.compare,id)
 assert.ok(unit.runs.length>=3&&unit.runs.every(([name,out])=>name&&out),id)
 const {output,pairs,note}=reviews[id]
 assert.ok(note&&output.length>=2&&pairs.length>=3,id)
 assert.ok([...output,...pairs].every(([left,right])=>left&&right),id)
 assert.equal(recall[id].length,5)
 checkBash(recall[id][1],id+' opening example')
 checkBash(unit.bash,id+' Bash comparison')
 const dir='../solutions/'+id+'/'
 const names=readdirSync(dir,{recursive:true}).filter(file=>/\.(yml|j2|cfg)$/.test(file)).sort()
 assert.deepEqual(Object.keys(unit.files).sort(),names,id)
 const sources=Object.fromEntries(names.map(name=>[name,readFileSync(dir+name,'utf8')]))
 const steps=readLines(unit,sources)
 assert.throws(()=>readLines(unit,{}),/файл/)
 for(const file of names){
  const stepsInFile=steps.filter(step=>step.file===file)
  const expected=sources[file].split(/\r?\n/).flatMap((line,j)=>line.trim()?[j+1]:[])
  assert.deepEqual(stepsInFile.map(step=>step.no),expected,id+' '+file)
  for(const key of Object.keys(unit.files[file]))assert.ok(expected.includes(+key),id+' unused note '+file+' '+key)
  files++
 }
 for(const {file,no,info} of steps){
  const label=`${id}/${file}:${no}`
  assert.equal(info.length,4,label)
  assert.ok(info.every(part=>typeof part==='string'&&part.trim()),label)
  total++
 }
}
console.log(total,'lines with explanations across',files,'files and',course.length,'lessons, Bash examples parsed')
