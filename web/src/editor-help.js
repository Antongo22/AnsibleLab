import {StateEffect,StateField} from '@codemirror/state'
import {EditorView,keymap,showTooltip,tooltips} from '@codemirror/view'
import {BookOpen,X} from 'lucide'
import {explainSelection} from './editor-lookup.js'
import './editor-help.css'

const setCard=StateEffect.define()
const card=StateField.define({
 create:()=>null,
 update(value,tr){
  if(tr.docChanged||tr.selection)return null
  for(const effect of tr.effects)if(effect.is(setCard))return effect.value
  return value
 },
 provide:field=>showTooltip.from(field)
})

function viewport(){
 const v=window.visualViewport
 const left=v?.offsetLeft||0,top=v?.offsetTop||0
 return {left:left+10,right:left+(v?.width||innerWidth)-10,
  top:Math.max(top,document.querySelector('header').getBoundingClientRect().bottom)+10,
  bottom:top+(v?.height||innerHeight)-10}
}

export function setupEditorHelp({icon,esc}){
 let timer
 function dismiss(view){
  const pending=!!timer
  clearTimeout(timer)
  timer=null
  if(!view?.state.field(card))return pending
  view.dispatch({effects:setCard.of(null)})
  return true
 }
 function tooltip({title,kind,definition,explanation,example},range){
  return {pos:range.from,end:range.to,arrow:true,create(view){
   const dom=document.createElement('div')
   dom.id='editorHelp'
   dom.setAttribute('role','region')
   dom.setAttribute('aria-label','Справка по выделению')
   dom.innerHTML=`<div class="help-scroll">
    <div class="help-top">${icon(BookOpen,15)}${esc(kind)}
     <button type="button" aria-label="Закрыть справку" title="Закрыть справку (Esc)">${icon(X,16)}</button>
    </div>
    <strong>${esc(title)}</strong>
    <p>${esc(definition)}</p>
    <div class="help-example">Пример</div>
    <pre><code>${esc(example)}</code></pre>
    <p class="help-result">${esc(explanation)}</p>
   </div>`
   // Keep the editor's focus and selection while reading or dismissing the card.
   dom.onmousedown=e=>e.preventDefault()
   dom.querySelector('button').onclick=()=>dismiss(view)
   return {dom,getCoords(){
    const start=view.coordsAtPos(range.from,1),end=view.coordsAtPos(range.to,-1)
    if(!start||!end)return start||end
    return {...start,bottom:end.bottom}
   }}
  }}
 }
 function extension(name){
  return [
   card,tooltips({parent:document.body,tooltipSpace:viewport}),
   keymap.of([{key:'Escape',run:dismiss,stopPropagation:true}]),
   EditorView.focusChangeEffect.of((state,focused)=>!focused&&state.field(card)?setCard.of(null):null),
   EditorView.updateListener.of(({view,state,selectionSet,docChanged,focusChanged})=>{
    if(!selectionSet&&!docChanged&&!focusChanged)return
    clearTimeout(timer)
    timer=null
    const range=state.selection.main
    if(!selectionSet||docChanged||range.empty||state.selection.ranges.length!==1||range.to-range.from>100)return
    const line=state.doc.lineAt(range.from)
    if(range.to>line.to)return
    const entry=explainSelection(name,line.text,range.from-line.from,range.to-line.from)
    if(!entry)return
    // Wait for a drag or a series of Shift+Arrow keystrokes to settle.
    timer=setTimeout(()=>{
     timer=null
     if(!view.hasFocus||view.state.selection.main!==range)return
     view.dispatch({effects:[
      setCard.of(tooltip(entry,range)),
      EditorView.announce.of([entry.title,entry.definition,'Пример',entry.example,entry.explanation].join('\n'))
     ]})
    },130)
   })
  ]
 }
 return {extension,dismiss}
}
