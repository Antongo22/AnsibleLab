import {localSlide,sshInventory,connectionSlide,terminalSlide} from './targets.js'
import {methods,fingerprint,machine,checks,manualSSH} from './ssh-slides.js'
import {classNotes} from './class-notes.js'
import {syllabus} from './syllabus.js'
import {slide} from './slide.js'
import {localWalks} from './local-walks.js'
import {remoteWalks} from './remote-walks.js'
import {extras,handoff} from './illustrations.js'

import {bridges} from './bridges.js'
import {experiments} from './experiments.js'

const goal=slide('Одно изменение, два сервера',
 'Сервер — компьютер, который отвечает на запросы. У сайта два сервера, blue и green. Что увидит посетитель, если обновить только один из них?',
 {type:'site'},
 'Пользователь открывает одну страницу, но ответить ему может любой сервер. Назовём старую версию v1, а новую v2. Обновим сначала одну копию, затем вторую. Нам понадобится способ повторить действие на всех машинах и проверить каждую.',
 'Как убедиться, что посетитель всегда увидит v2?',
 'Отправить запрос к каждому серверу и сравнить версии. Один успешный ответ ничего не говорит о второй копии.')
const preview=slide('Подстановка или просто текст?',
 'Переменная release хранит версию сайта. Меняй значение и способ записи сообщения. Сравни вывод с текстом задачи.',
 {type:'preview'},
 'Программа подставляет значение в двойные фигурные скобки. Вариант с постоянной печатает v1 при любом входе. Вариант с текстом выведет само слово release. Та же подстановка работает с именем узла.',
 'Чем опасно проверять только одну версию?',
 'Пока значение release совпадает с постоянной, обе записи выглядят правильными. Поменяй вход и проверь ещё раз.')

const walks={...localWalks,...remoteWalks}
const names={scene:'Схема',walk:'По строкам',model:'Опыт',fix:'Ошибка',preview:'Опыт',table:'Сравнение',flow:'Схема'}
export const chapters=[...syllabus,{id:'home',title:'Самостоятельная работа',section:'После пары',lesson:1,slides:handoff}]
export const full=[]
// Original links 1–3 stay valid even when extra material belongs between them.
for(const [i,chapter] of chapters.entries()){
 const {id,lesson,slides}=chapter
 const add=(card,key,tab)=>full.push({...card,chapter:i,id,lesson,key,tab:tab||names[card.visual.type]})
 if(id==='home'){
  slides.forEach((card,j)=>add(card,j+1,['Маршрут','Проверка','Сдача'][j]))
  continue
 }
 const [syntax,transfer]=bridges(id)
 if(id==='keys'){
  add(slides[0],1,'Подключение')
  add(methods,5,'Способы входа')
  add(slides[1],2,'Создать ключ')
  add(fingerprint,4,'Отпечаток')
  add(slides[2],3,'Доступ')
  add(machine,6,'Inventory')
  add(checks,8,'Проверка')
  add(syntax,7,'Синтаксис')
  add(transfer,9,'Практика')
  continue
 }
 if(id==='start')add(goal,5,'Введение')
 add(slides[0],1,id==='11'?'Схема':'Задача')
 if(id==='10')add(manualSSH,6,'SSH и Bash')
 if(id==='install')add(extras.install,4)
 if(id==='inventory')add(extras.inventory,4)
 add(slides[1],2,id==='inventory'?'Выбор целей':id==='11'?'Файлы':'Пример')
 if(id==='inventory')add(localSlide,5,'Локально')
 if(id==='ssh'){
  add(sshInventory,5,'По строкам')
  add(connectionSlide,6,'Local и SSH')
  add(terminalSlide,8,'Команды')
 }
 add(syntax,7,'Синтаксис')
 if(walks[id])add(walks[id][0],4,id==='11'?'Bash':null)
 if(extras[id]&&id!=='install'&&id!=='inventory'&&extras[id].visual.type!=='fix')add(extras[id],walks[id]?6:4)
 if(id==='01')add(preview,6)
 if(experiments[id])add(experiments[id],8,'Опыт')
 add(slides[2],3,'Результат')
 if(walks[id])add(walks[id][1],5)
 if(extras[id]?.visual.type==='fix')add(extras[id],4)
 add(transfer,9,'Практика')
}
export const sections=[
 {title:'От сайта к первому запуску',minutes:12,slides:'start/5 start/1 start/2 start/3 install/1 install/3 project/2'},
 {title:'Читаем и запускаем YAML',minutes:18,slides:'yaml/1 config/2 inventory/2 adhoc/4 01/2 01/4 01/6 01/3 yaml/4'},
 {title:'Файлы, данные и шаблоны',minutes:16,slides:'02/7 02/4 02/1 check/4 03/1 04/8 05/1 06/6'},
 {title:'От файла к серверу',minutes:15,slides:'07/1 07/7 08/6 09/1 galaxy/1 keys/1 ssh/6'},
 {title:'Два узла и проверка сайта',minutes:18,slides:'10/8 11/1 priority/1 12/8 vault/1 secrets/1 13/6 13/8 14/8'},
 {title:'Выпуск и самостоятельная работа',minutes:11,slides:'environments/1 15/6 home/1 home/2 home/3'}
]
export const address=page=>page.id+'/'+page.key
export const lessonPlan=sections.flatMap((section,block)=>section.slides.split(' ').map(ref=>{
 const page=full.find(page=>address(page)===ref)
 if(!page)throw Error('Missing slide '+ref)
 return {...page,...classNotes[ref],block}
}))
