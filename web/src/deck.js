import {syllabus} from './syllabus.js'
import {slide} from './slide.js'
import {localWalks} from './local-walks.js'
import {remoteWalks} from './remote-walks.js'
import {extras,handoff} from './illustrations.js'

const goal=slide('Одно изменение, два сервера',
 'У колледжа есть сайт с расписанием. Сегодня аудитория изменилась. Как сделать так, чтобы оба сервера показывали одно и то же объявление?',
 {type:'site'},
 'Пользователь открывает одну страницу, но ответить ему может любой сервер. Если исправить объявление только на одном, часть группы уйдёт не туда. За эту пару мы пройдём путь от одного сообщения на ноутбуке до обновления двух копий сайта через Ansible.',
 'Как убедиться, что группа увидит новый кабинет независимо от сервера?',
 'Проверить содержимое страницы на каждом узле. Успешный ответ одного сервера ничего не сообщает о втором.')
const preview=slide('Подстановка или просто текст?',
 'В примере переменная room хранит номер кабинета. Меняй номер и способ записи сообщения. Сравни, что получает пользователь.',
 {type:'preview'},
 'Это модель подстановки из плейбука с объявлением. В редакторе урока 01 вместо room понадобится переменная имени узла. Её уже знает Ansible, объявлять её в vars не нужно. Чтобы получить зачёт, запусти и проверь свою работу в редакторе.',
 'Почему пример с постоянным числом может случайно пройти первую проверку глазами?',
 'Пока число совпадает с текущей аудиторией, результат кажется правильным. При смене room постоянная строка не изменится.')

const walks={...localWalks,...remoteWalks}
const names={scene:'Схема',walk:'По строкам',model:'Опыт',fix:'Ошибка',preview:'Опыт',table:'Сравнение',flow:'Схема'}
export const chapters=[...syllabus,{id:'home',title:'Самостоятельная работа',section:'После пары',lesson:1,slides:handoff}]
export const full=[]
// Original links 1–3 stay valid even when extra material belongs between them.
for(const [i,chapter] of chapters.entries()){
 const {id,lesson,slides}=chapter
 const add=(card,key,tab)=>full.push({...card,chapter:i,id,lesson,key,tab:tab||names[card.visual.type]})
 if(id==='start')add(goal,5,'Введение')
 add(slides[0],1,id==='home'?'Маршрут':'Разбор')
 if(id==='install')add(extras.install,4)
 add(slides[1],2,id==='home'?'Проверка':'Пример')
 if(extras[id]&&id!=='install')add(extras[id],walks[id]?6:4)
 if(walks[id]){
  add(walks[id][0],4)
  if(id==='01')add(preview,6)
  add(walks[id][1],5)
 }
 add(slides[2],3,id==='home'?'Сдача':'Демо')
}
export const sections=[
 {title:'От сайта к списку машин',minutes:12,slides:'start/5 start/1 start/4 install/3 install/4 project/2 inventory/4'},
 {title:'Читаем и запускаем YAML',minutes:18,slides:'project/4 config/2 adhoc/4 yaml/1 yaml/4 01/4 01/6 01/3 02/4'},
 {title:'Файлы, данные и шаблоны',minutes:16,slides:'02/1 check/4 03/4 04/4 05/4 06/6 06/2 07/2'},
 {title:'От файла к серверу',minutes:15,slides:'08/6 08/2 09/1 09/4 galaxy/1 keys/1 ssh/4'},
 {title:'Два узла и проверка сайта',minutes:18,slides:'10/3 11/4 priority/1 12/2 vault/1 secrets/1 13/6 13/2 14/4'},
 {title:'Выпуск и самостоятельная работа',minutes:11,slides:'environments/1 15/6 home/1 home/2 home/3'}
]
export const address=page=>page.id+'/'+page.key
export const lessonPlan=sections.flatMap((section,block)=>section.slides.split(' ').map(ref=>{
 const page=full.find(page=>address(page)===ref)
 if(!page)throw Error('Missing slide '+ref)
 return {...page,block}
}))
