import {prepare} from './src/preparation.js'
import {guideMarkdown} from './src/guide.js'
// Keep the Markdown reader, the examples on disk and the slide panels in sync.
// Only the marked theory section and the example files are generated.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {examples,syntaxFor} from './src/syntax.js'
import {full} from './src/deck.js'
import {taskIntro} from './src/task-syntax.js'
import {parseLesson} from './src/lesson.js'

const root=fileURLToPath(new URL('../',import.meta.url))
const mode=process.argv[2]
assert.ok(['--write','--check','--cases'].includes(mode))
const read=path=>readFileSync(resolve(root,path),'utf8')
function material(path,content){
 const file=resolve(root,path)
 if(existsSync(file)&&read(file)===content)return
 if(mode!=='--write')throw Error('Обнови '+path+' командой npm run syntax из папки web')
 mkdirSync(dirname(file),{recursive:true})
 writeFileSync(file,content)
}
const tick=String.fromCharCode(96)
const inline=s=>tick+s+tick
const block=(lang,s)=>[tick.repeat(3)+lang,s,tick.repeat(3)].join('\n')
const cell=s=>s.replaceAll('|','\\|')
const start='### Разбор синтаксиса'
function chapter(v,page){
 const folder='examples/syntax/'+v.id+'/'
 const tables=v.groups.map(({kind,label,rows})=>{
  const intro=kind==='intro'?page.lead:kind==='task'?taskIntro[v.id]:'**'+v.title+'**. Файлы находятся в '+inline(folder)+'. Пример можно запустить отдельно от задания.'
  const body=rows.map(([key,value])=>'| '+cell(inline(key))+' | '+cell(value)+' |').join('\n')
  return '**'+label+'**\n\n'+intro+'\n\n| Запись | Как читать |\n|---|---|\n'+body
 })
 const files=Object.entries(v.files).map(([name,value])=>{
  const path=folder+name
  assert.ok(resolve(root,path).startsWith(resolve(root,folder)+'/'))
  material(path,value+'\n')
  const lang=name.endsWith('.yml')?'yaml':name.endsWith('.j2')?'jinja2':'text'
  return '**'+inline(name)+'**\n\n'+block(lang,value)
 })
 return [
  start,
  ...tables,
  ...files,
  'Открой терминал в папке AnsibleLab после первого запуска '+inline('./lab web')+'. Команда '+inline(v.setup[0])+' выбирает инструменты проекта для этого окна.'+(v.setup.includes('./lab up')?' Запусти Docker. Команда '+inline('./lab up')+' подготовит два учебных узла и список для входа по SSH.':''),
  block('bash',v.setup.join('\n')),
  ...(v.prepare?['В другом терминале из той же папки запусти временный сервер. Оставь его работать до конца опыта, затем останови клавишами **Ctrl+C**.',block('bash',v.prepare)]:[]),
  'В окне, где ты выполнил '+inline('source')+', запусти пример. Сначала попробуй предсказать результат.',
  block('bash',v.run),
  'Полный вывод команд при первом запуске. Пути, порты и порядок ответов узлов могут отличаться.',
  ...v.steps.filter(step=>step.output).flatMap(({command,output})=>[
   command.startsWith('cat ')?'Содержимое '+inline(command.slice(4)):inline(command),
   block('text',output)
  ]),
  v.note
 ].join('\n\n')
}

const cases=[]
for(const id of Object.keys(examples).sort()){
 const page=full.find(p=>p.id===id&&p.key===7)
 const v=page?.visual||syntaxFor(id,[],read('lessons/01.md'))
 assert.equal(v.type,'syntax',id)
 const rows=v.groups.flatMap(group=>group.rows)
 assert.ok(v.title&&v.run&&v.out&&v.note&&rows.length>=4,id)
 assert.ok(rows.every(pair=>pair.length===2&&pair.every(s=>typeof s==='string'&&s.trim())),id)
 if(/^\d+$/.test(id)){
  const path='lessons/'+id+'.md'
  let lesson=read(path).replace(/\n### Перед практикой\n[^]*?(?=\n## Входные данные\n)/,'')
  lesson=lesson.replace('## Входные данные',()=>guideMarkdown(prepare(Number(id)))+'\n\n## Входные данные')
  if(lesson.includes(start)){
   const tail=lesson.indexOf('## Проверь себя')
   assert.ok(tail>lesson.indexOf(start)&&!lesson.slice(lesson.indexOf(start)+start.length,tail).includes('\n### '),path)
   lesson=lesson.slice(0,lesson.indexOf(start))+lesson.slice(tail)
  }
  const insert=lesson.indexOf('## Проверь себя')
  assert.ok(insert>0&&lesson.includes('## Теория'),path)
  const updated=lesson.slice(0,insert)+chapter(v,page)+'\n\n'+lesson.slice(insert)
  assert.ok(parseLesson(updated).theory.includes(start),path)
  material(path,updated)
 }else{
  for(const [name,text] of Object.entries(v.files||{})){
   const file=read('examples/intro/'+name).trimEnd()
   assert.ok(file===text,id+' / '+name)
  }
 }
 cases.push({id,run:v.commands,out:v.out,prepare:v.prepare,steps:v.steps})
}
assert.equal(cases.length,31)
if(mode==='--cases'){
 const {runs}=full.find(page=>page.id==='ssh'&&page.key===6).visual
 cases.push({id:'kernel',steps:runs,run:'examples/kernel.yml'})
 console.log(JSON.stringify(cases))
}
else console.log('Syntax tables and example files verified for 15 exercises, 15 reference topics and the handoff')
