import {basics} from './foundations.js'
import {lectures} from './lectures.js'
import {course} from './course.js'

// Stable URLs and exercise numbers are independent of the order of the lectures.
const part=(id,title,lesson,section='')=>({id,title,lesson,section,slides:basics[id]})
const lab=(n,section='')=>({id:String(n).padStart(2,'0'),title:course[n-1][0],lesson:n,section,slides:lectures[n-1]})
export const syllabus=[
 part('start','Архитектура Ansible',1,'С чего начать'),
 part('install','Установка и запуск',1),
 part('project','Учебный проект',1),
 part('config','Настройки ansible.cfg',1),
 part('inventory','Список узлов',1),
 part('adhoc','Ad-hoc команды',1),
 part('yaml','Основы YAML',1),
 lab(1,'Плейбуки и модули'),lab(2),
 part('check','План и проверка',2),
 lab(3),lab(4),lab(5),lab(6),lab(7),lab(8),lab(9),
 part('galaxy','Galaxy и коллекции',9),
 part('keys','Ключи SSH',10,'Подключение и данные'),
 part('ssh','Настройка SSH',10),
 lab(10),lab(11),
 part('priority','Приоритет переменных',11),
 lab(12),
 part('vault','Ansible Vault',12),
 part('secrets','Секреты в плейбуке',12),
 lab(13,'Выпуск приложения'),lab(14),
 part('environments','Структура проекта',15),
 lab(15)
]

export function locationLabel(id,step){
 if(/^\d+$/.test(id))return 'AnsibleLab'
 if(id==='install')return 'папка для клонирования'
 if(id==='ssh'&&step===2)return 'AnsibleLab'
 return 'examples/intro'
}
