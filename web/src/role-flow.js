import './role-flow.css'
import {syntaxOutputs} from './syntax-outputs.js'

// The fenced diagram stays readable in Markdown and ./lab learn 9.
// Both web readers display the same simulation without touching student files.
const runs=[
 {args:'example.yml',days:7,why:'В example.yml указано только имя роли. Срок берём из defaults.'},
 {args:'custom.yml',days:14,why:'В custom.yml передали параметр роли. Он заменил 7 на 14 только для этого вызова.'},
 {args:'custom.yml -e days=30',days:30,why:'Ключ -e задаёт 30 на один запуск. В custom.yml осталось 14, в defaults осталось 7.'}
]

export function mountRoleFlow(root){
 const marker=root.querySelector('code.language-role-flow')
 if(!marker)return
 const figure=document.createElement('figure')
 figure.className='role-flow'
 figure.innerHTML=`
  <figcaption>Срок хранения
   <span class="role-options" role="group" aria-label="Как передать срок хранения">
    <button type="button">По умолчанию</button><button type="button">В плейбуке</button><button type="button">Через -e</button>
   </span>
  </figcaption>
  <div class="role-command"></div>
  <div class="role-sources">
   <div><span>defaults/main.yml</span><strong>days: 7</strong></div>
   <div><span></span><strong></strong></div>
   <div><span>Параметр -e</span><strong></strong></div>
  </div>
  <div class="role-action"><span aria-hidden="true">↓</span> tasks/main.yml · ansible.builtin.template</div>
  <div class="role-files">
   <div><span>templates/policy.j2</span><strong>KEEP_DAYS={{ days }}</strong></div>
   <span class="role-arrow" aria-hidden="true">→</span>
   <div><span>policy.env</span><strong></strong></div>
  </div>
  <div class="role-reason" aria-live="polite"></div>
  <details><summary>Полный вывод на чистом стенде</summary><pre><code></code></pre></details>`
 const find=s=>figure.querySelector(s)
 const sources=find('.role-sources').children
 const buttons=Array.from(figure.querySelectorAll('button'))
 function choose(i){
  const {args,days,why}=runs[i]
  const command='ansible-playbook '+args
  const result='KEEP_DAYS='+days
  find('.role-command').textContent=command
  sources[1].querySelector('span').textContent=i?'custom.yml':'example.yml'
  sources[1].querySelector('strong').textContent=i?'days: 14':'не задано'
  sources[2].querySelector('strong').textContent=i===2?'days=30':'не задано'
  buttons.forEach((b,j)=>{
   b.setAttribute('aria-pressed',j===i)
   sources[j].classList.toggle('chosen',j===i)
  })
  find('.role-files div:last-child strong').textContent=result
  find('.role-reason').textContent=why
  find('pre code').textContent='$ '+command+'\n'+syntaxOutputs['09'][0]+'\n\n$ cat policy.env\n'+result
 }
 buttons.forEach((b,i)=>b.onclick=()=>choose(i))
 choose(0)
 marker.closest('pre').replaceWith(figure)
}
