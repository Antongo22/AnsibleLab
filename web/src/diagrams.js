// SVG uses a shared viewBox and no document-wide IDs. Each phase can stand alone.
const ink='#15284b', blue='#305eef', teal='#08795f', amber='#955006'
const muted='#526686', edge='#b4c6e8', white='#fff', paper='#f2f6ff'
const mint='#d6f6eb', ice='#dfebff', sand='#ffedcd'
const nodes=['blue','green']
const rect=(x,y,w,h,r,fill,border='none',weight=2)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${border}" stroke-width="${weight}"/>`
const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const path=(d,stroke,weight=3,fill='none',dash='')=>
  `<path d="${d}" stroke="${stroke}" stroke-width="${weight}" stroke-linejoin="round" stroke-linecap="round" fill="${fill}"${dash?' stroke-dasharray="'+dash+'"':''}/>`
const text=(x,y,value,size=20,color=ink,weight=600,anchor='middle')=>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${value}</text>`
const pill=(cx,cy,w,value,bg,color=ink,size=18)=>
  rect(cx-w/2,cy-17,w,34,10,bg)+text(cx,cy+6,value,size,color,650)
const tip=(x,y,color,dir=1)=>path(`M${x-dir*9} ${y-7}l${dir*9} 7 -${dir*9} 7`,color,3.5)
const down=(x,y,color)=>path(`M${x-6} ${y-7}l6 7 6 -7`,color)
const check=(x,y,color)=>dot(x,y,13,color)+path(`M${x-6} ${y}l4 4 8 -9`,white)
const chrome=(x,y)=>[0,1,2].map(i=>dot(x+14*i,y,4,'#a8bde6')).join('')

function rack(x,y,w,active){
  return [0,1].map(i=>{
    const top=y+29*i
    return rect(x,top,w,25,6,ink)+rect(x+13,top+9,w*.45,7,3,'#536e99')+
      dot(x+w-30,top+12,3.5,'#768fb9')+dot(x+w-15,top+12,4,active?'#51e2b9':'#99bfff')
  }).join('')
}

function control(p){
  const done=p===2, link=done?teal:blue
  const screen=rect(31,90,183,137,12,ink)+chrome(51,109)+
    path('M33 126H212','#445d86',2)+
    text(122,161,done?'blue    ok':'hosts: web',21,done?'#80f2d0':white)+
    text(122,197,done?'green   ok':'tasks: …',20,done?'#80f2d0':'#b4ceff')+
    path('M31 222H214L229 235Q228 241 220 241H25Q17 241 16 235Z','#7796cc',2,edge)+
    rect(101,225,42,6,3,'#728fc1')+text(122,273,'Контроллер',21)
  const group=rect(335,25,201,280,18,p===0?ice:white,p===0?blue:edge)+
    text(435,57,'Группа web',21,blue,700)
  const rows=nodes.map((name,i)=>{
    const y=137+i*108, from=154+42*i
    const cable=path(`M223 ${from}H244Q258 ${from} 258 ${y}H351`,p===0?edge:link,3,'none',p===0?'5 7':'')
    return cable+(p===0?'':done?tip(223,from,teal,-1):tip(351,y,blue))+
      (p?text(294,y-12,done?'ok':'SSH',19,link,700):'')+
      text(435,y-38,'Linux · '+name,19)+rack(359,y-26,153,done)
  }).join('')
  return [`Контроллер и группа web. ${['Выбраны два Linux-узла blue и green','Задачи отправляются на обе машины по SSH','Оба узла вернули ok'][p]}.`,screen+group+rows]
}

function local(p){
  const frame=rect(58,21,444,242,14,ink)+rect(68,31,424,215,7,white)+
    path('M58 260H502L534 276Q532 282 521 282H39Q28 282 26 276Z','#90aad5',2,edge)+
    rect(243,263,74,7,3,'#718ec2')+text(280,64,'ansible_connection: local',21,ink,650)
  const routes=nodes.map((name,i)=>{
    const x=172+216*i, end=231+98*i, active=p===i||p===2, c=active?blue:edge
    return pill(x,105,144,name,active?blue:paper,active?white:muted,20)+
      path(`M${x} 125V137Q${x} 151 ${end} 151V168`,c,active?3:2)+down(end,168,c)
  }).join('')
  const folder=path('M147 224V183Q147 176 154 176H213L224 185H406Q413 185 413 192V224Z',p===2?teal:blue,2,p===2?mint:ice)+
    text(280,211,'Общие файлы',20,p===2?teal:ink)+
    text(280,312,['blue на этом ноутбуке','green на том же ноутбуке','Одна файловая система'][p],20,p===2?teal:ink)
  return [`Локальное подключение. ${['Цель blue работает на ноутбуке','Цель green работает на том же ноутбуке','Имена blue и green используют общую файловую систему'][p]}.`,frame+routes+folder]
}

function config(p){
  const updated=p>0, applied=p===2
  const file=text(114,45,'На диске',21)+
    path('M49 73H152L189 110V232Q189 242 179 242H49Q39 242 39 232V83Q39 73 49 73Z',updated?teal:blue,3,white)+
    path('M152 74V110H187',updated?teal:blue,3,updated?mint:ice)+
    rect(59,99,66,8,4,edge)+rect(59,121,99,8,4,edge)+
    pill(114,179,93,updated?'v2':'v1',updated?mint:ice,updated?teal:blue,24)+
    text(114,225,'desired.txt',18)
  const pins=[0,1,2,3].map(i=>{
    const x=397+32*i, y=111+32*i
    return path(`M${x} 73v15M${x} 228v15M358 ${y}h17M515 ${y}h17`,muted,6)
  }).join('')
  const process=text(445,45,'В процессе',21)+pins+
    rect(370,84,150,148,19,ink)+rect(383,97,124,122,12,'#233c66')+
    path('M397 123h21l7 -12 12 23 10 -16 8 5h37',applied?'#80f2d0':'#96beff',3)+
    text(445,174,applied?'v2':'v1',36,white,700)+text(445,205,'active.txt',18,white)
  const state=[
    text(279,171,'=',44,blue),
    text(279,128,'notify',20,amber)+path('M204 158H252M306 158H349',amber,3,'none','4 6')+
      dot(279,158,20,sand)+path('M279 145v14l8 5',amber)+text(279,207,'в очереди',18,amber),
    text(279,138,'handler',19,teal)+path('M204 158H350',teal)+tip(350,158,teal)+check(279,191,teal)
  ][p]
  const message=['Версии совпадают','Файл обновлён, процесс ещё на v1','Новые настройки применены'][p]
  return [`Файл ${updated?'v2':'v1'}, процесс ${applied?'v2':'v1'}. ${message}.`,
    file+process+state+pill(280,288,400,message,[ice,sand,mint][p],[blue,amber,teal][p])]
}

function ports(p){
  const browser=text(141,42,'Браузер на хосте',21)+
    rect(20,66,241,218,14,white,edge)+chrome(43,87)+path('M21 107H260',edge,2)
  const routes=nodes.map((name,i)=>{
    const y=150+i*86, active=p===0||p===i+1, c=active?blue:muted
    const box=rect(360,y-39,178,78,8,active?ice:paper,active?blue:edge)+
      [370,528].map(x=>path(`M${x} ${y-30}v60`,active?'#8aa9ed':edge,4)).join('')+
      text(449,y-6,name,21,c,700)+text(449,y+21,'Nginx · 8080',18,active?ink:muted)
    return rect(32,y-23,217,46,9,active?ice:paper)+
      text(141,y+7,'127.0.0.1:'+String(51001+i),20,active?ink:muted,650)+
      path(`M262 ${y}H348`,active?blue:edge,active?4:2,'none',active?'':'5 6')+
      tip(348,y,active?blue:edge)+box
  }).join('')
  return [`Публикация портов Docker. ${['На хосте порты 51001 и 51002 ведут на порт 8080 двух контейнеров','Порт 51001 ведёт в blue на порт 8080','Порт 51002 ведёт в green на порт 8080'][p]}.`,
    browser+text(449,42,'Контейнеры',21)+text(449,92,'Docker',19,muted)+routes+text(280,315,'Внешние порты приведены для примера',17,muted,500)]
}

function release(p){
  const heading=['До обновления','Проверяем первый узел','Оба узла обновлены'][p]
  const machines=nodes.map((name,i)=>{
    const x=26+296*i, updated=p>i, accent=updated?teal:blue
    return rect(x,70,212,152,12,white,updated?teal:edge)+chrome(x+18,91)+
      text(x+136,98,name,20,ink,700)+path(`M${x+1} 111h210`,edge,2)+
      rect(x+18,136,54,10,5,accent)+rect(x+18,159,80,7,3,edge)+rect(x+18,178,70,7,3,edge)+
      pill(x+155,166,75,updated?'v2':'v1',updated?mint:ice,accent,24)+
      rack(x+12,244,188,updated)
  }).join('')
  const bridge=p===1?path('M244 166h72',amber,3,'none','4 6')+
    dot(280,166,20,sand)+path('M274 158v16M286 158v16',amber,5):
    p===2?check(280,166,teal):path('M249 166h61',blue)+tip(310,166,blue)
  return [`Выпуск по одному узлу. blue ${p?'v2':'v1'}, green ${p===2?'v2':'v1'}. ${heading}.`,
    text(27,43,heading,22,ink,700,'start')+pill(460,36,142,'serial: 1',ice,blue)+machines+bridge]
}

function template(p){
  const input=text(24,43,'upstreams',20,ink,650,'start')+
    nodes.map((name,i)=>pill(271+166*i,36,140,name,p===i+1?blue:white,p===i+1?white:ink,19)).join('')
  const source=rect(20,69,520,115,13,ink)+
    text(40,100,'{% for node in upstreams %}',19,'#9cc6ff',560,'start')+
    text(40,134,'server={{ node }}:8080',21,p?'#ffdb99':white,650,'start')+
    text(40,166,'{% endfor %}',19,'#9cc6ff',560,'start')+text(485,100,'Jinja2',18,'#c9ddff')
  const result=text(24,219,'service.conf',19,ink,650,'start')+path('M284 191v28',blue)+down(284,219,blue)+
    rect(20,231,520,82,11,white,edge)+
    (p===0?text(41,279,'Ожидаем подстановку',19,muted,500,'start'):
      nodes.slice(0,p).map((name,i)=>text(41,263+32*i,`server=${name}:8080`,21,p===i+1?teal:ink,630,'start')+
        check(507,256+32*i,teal)).join(''))
  return [`Шаблон Jinja2. ${['В списке upstreams два узла, blue и green','Первый проход добавил server=blue:8080','Второй проход добавил server=green:8080 после server=blue:8080'][p]}.`,input+source+result]
}

const scenes={control,local,config,ports,release,template}
export function diagram(id,phase=0){
  if(!Object.hasOwn(scenes,id)||!Number.isInteger(phase)||phase<0||phase>2)return ''
  const [label,body]=scenes[id](phase)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 330" width="100%" role="img" aria-label="${label}" font-family="Inter, Arial, sans-serif">${rect(0,0,560,330,20,paper)}${body}</svg>`
}
