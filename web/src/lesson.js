// Keep lesson text in one place. Headings are part of the content contract.
export const headings=['Входные данные','Что нужно сделать','Ожидаемый результат','Теория','Проверь себя','Подсказка']
export function parseLesson(text){
 const parts=text.replaceAll('\r\n','\n').trim().split(/^## (.+)$/m)
 const intro=parts.shift().split('\n### Перед практикой\n')[0].split('\n').slice(1).join('\n').trim()
 const fields=headings.map(title=>{
  if(parts.shift()!==title)throw Error('Проверь заголовок «'+title+'» в уроке')
  return parts.shift().trim()
 })
 if(parts.length||fields.some(value=>!value))throw Error('Проверь состав разделов урока')
 const [input,task,expected,theory,check,hint]=fields
 return {intro,input,task,expected,theory,check,hint}
}

export function readingSections({theory,check}){
 const [intro,...parts]=theory.split(/^### /m)
 const sections=parts.map(part=>{
  const [title,...lines]=part.trim().split('\n')
  return {title,body:lines.join('\n').trim()}
 })
 if(intro.trim())sections.unshift({title:'Введение',body:intro.trim()})
 return [...sections,{title:'Проверь себя',body:check}]
}
