// The Bash example runs locally and only prints the values for each host.
export const nodeBash=String.raw`for host in blue green; do
  region=classroom
  weight=10
  if [[ $host == green ]]; then
    weight=30
  fi
  printf '%s\n' "$host" \
    "REGION=$region" "WEIGHT=$weight"
done`

export const nodeCases=[
 {
  label:'Только группа',host:{},
  notes:'В group_vars/web.yml лежат общие настройки группы web. Пустой словарь {} в host_vars/green.yml оставляет обе настройки без изменений. Если подставить переменные в текст, оба узла получат вес 10.'
 },
 {
  label:'Свой вес у green',host:{weight:30},
  notes:'Группа web задаёт регион и вес для обоих узлов. У blue нет своего файла, он получает 10. У green значение weight из host_vars/green.yml важнее 10 из group_vars/web.yml. Переменную region узел не меняет, поэтому у обоих остаётся classroom.'
 },
 {
  label:'-e region=test',host:{weight:30},extra:{region:'test'},
  notes:'Команда ./lab run 11 -e region=test задаёт регион для обоих узлов на один запуск. Для каждой переменной Ansible выбирает источник отдельно. Вес blue по-прежнему задаёт группа, а вес green берётся из файла узла.'
 },
 {
  label:'-e weight=50',host:{weight:30},extra:{weight:50},
  notes:'Команда ./lab run 11 -e weight=50 задаёт вес обоим узлам. Параметр -e имеет приоритет и над 10 из web.yml, и над 30 из green.yml. Файлы YAML остаются прежними. Следующий запуск без -e вернёт веса 10 и 30.'
 },
 {
  label:'Аналогия с Bash',host:{weight:30},bash:true,
  notes:'В начале каждого прохода Bash задаёт общие значения, как group_vars/web.yml. Условие if играет роль host_vars/green.yml. Команда printf печатает имя и две строки. В плейбуке copy записывает эти строки в файл на узле.'
 }
]

// Scope the model to the two scalar variables and the sources on this slide.
export const webVars={region:'classroom',weight:10}
export function nodeValues({host,play,extra},name){
 return {...webVars,...(name==='green'?host:{}),...play,...extra}
}

export function nodeText(config,name){
 const {region,weight}=nodeValues(config,name)
 return `REGION=${region}\nWEIGHT=${weight}`
}
