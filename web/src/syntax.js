import {taskRows} from './task-syntax.js'
import {baseSyntax} from './base-syntax.js'
import {localSyntax} from './local-syntax.js'
import {remoteSyntax} from './remote-syntax.js'

const home={
 title:'Урок в терминале',
 dir:'AnsibleLab',run:'./lab learn 1',out:'# 01. Первый плейбук и имя узла',
 rows:[
  ['./lab','Открыть программу lab из текущей папки'],
  ['learn 1','Прочитать урок 01 в терминале'],
  ['hint 1','Получить подсказку к этому же уроку'],
  ['plan 1','Запросить прогноз без обычного применения'],
  ['run 1','Выполнить свой плейбук с текущими входами'],
  ['check 1','Проверить задание и при успехе сохранить отметку']
 ],
 note:'Число после действия выбирает урок. Для learn 2 заголовок начнётся с номера 02. Чтение, просмотр подсказки и запуск примера не меняют зачёт.'
}

export const examples={...baseSyntax,...localSyntax,...remoteSyntax,home}

// Keep the initial lecture, task expressions and runnable examples distinct.
// A student can switch to the example without mixing its values with the assignment.
export function syntaxFor(id,summary=[]){
 const example=examples[id]
 const dir=example.dir||(/^\d+$/.test(id)?'AnsibleLab':'examples/intro')
 const setup=id==='home'?[]:['source .venv/bin/activate']
 if(example.run.includes('.state/hosts.yml'))setup.push('./lab up')
 if(dir!=='AnsibleLab')setup.push('cd '+dir)
 const seen=new Set()
 const groups=[]
 for(const [kind,label,items] of [['intro','Главное',summary],['task','В задании',taskRows[id]||[]],['example','В примере',example.rows]]){
  const rows=items.filter(([token])=>{
   if(seen.has(token))return false
   seen.add(token)
   return true
  })
  if(rows.length)groups.push({kind,label,rows})
 }
 return {...example,setup,commands:[...setup,example.run].join('\n'),groups,type:'syntax',id}
}
