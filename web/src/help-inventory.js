// The same YAML keys have different meanings in a play, an inventory and Compose.
const host=name=>[
  'Узел группы web в .state/hosts.yml.',
  `В плейбуке hosts: ${name} выберет только этот узел. При hosts: web он получит задачи вместе со вторым участником группы. После ./lab up команда ниже покажет выбор без запуска задач.`,
  `./lab ansible ${name} --list-hosts`
]

export const inventoryHelp={
  hosts: [
    'Под этим ключом перечисляют узлы текущей группы.',
    'В .state/hosts.yml узлы blue и green входят в web. В локальном inventory.yml под all и hosts записан localhost. Плейбук выбирает участников из того файла, который указан через -i.',
    'web:\n  hosts:\n    blue: {}\n    green: {}'
  ],
  blue:host('blue'),
  green:host('green'),
  vars: [
    'Общие переменные для участников группы.',
    'Оба узла получают имя пользователя student. Порты у них разные, поэтому ansible_port задают отдельно под именем каждого узла.',
    'web:\n  vars:\n    ansible_user: student'
  ]
}

const service=name=>[
  'Имя сервиса Docker Compose.',
  `Команда ./lab up запускает контейнер ${name} и записывает узел с таким же именем в группу web файла .state/hosts.yml. После запуска можно войти в него через ./lab ssh ${name}.`,
  `services:\n  ${name}:\n    image: ith-ansible-node:local\n    hostname: ${name}`
]

export const composeHelp={
  name: [
    'Общее имя проекта Docker Compose.',
    'Compose объединяет контейнеры и сеть стенда в один проект. Список целей для Ansible находится в .state/hosts.yml.',
    'name: ith-ansible-school'
  ],
  services: [
    'Раздел с описанием сервисов, которые запускает Docker Compose.',
    'В курсе два сервиса, blue и green. Каждый получает свой контейнер. Команда ./lab up объединяет их имена в группу web для Ansible.',
    'services:\n  blue: {image: ith-ansible-node:local}\n  green: {image: ith-ansible-node:local}'
  ],
  blue:service('blue'),
  green:service('green'),
  hostname: [
    'Имя компьютера, которое видят программы внутри контейнера.',
    'В этом примере команда hostname внутри blue выводит blue. Переменная inventory_hostname берёт имя из inventory. На стенде эти два имени специально совпадают.',
    'hostname: blue'
  ],
  'x-node': [
    'Общие настройки обоих контейнеров.',
    'В YAML запись &node даёт блоку имя. Строка <<: *node добавляет его настройки в описание каждого сервиса. Так у blue и green один образ и одинаковые внутренние порты.',
    'x-node: &node\n  image: ith-ansible-node:local\nservices:\n  blue: {<<: *node}'
  ],
  image: [
    'Имя образа, из которого создают контейнеры.',
    'Оба контейнера используют один образ. В конце имени local обозначает тег образа. Способ подключения Ansible задаётся отдельно.',
    'image: ith-ansible-node:local'
  ],
  build: [
    'Каталог, из которого Docker собирает образ.',
    'В проекте файл infra/Dockerfile описывает установку Python, сервера SSH и Nginx.',
    'build: ./infra'
  ],
  environment: [
    'Переменные окружения, которые Compose передаёт внутрь контейнера.',
    'Команда ./lab up передаёт открытый ключ через LAB_PUBLIC_KEY. При старте контейнер добавляет его в список разрешённых ключей пользователя student.',
    'environment:\n  LAB_PUBLIC_KEY: ${LAB_PUBLIC_KEY:-}'
  ],
  ports: [
    'Правила перенаправления портов с компьютера в контейнер.',
    'Пустое место между двоеточиями оставляет выбор внешнего порта Docker. Для SSH внутри контейнера используется 22, для сайта 8080. Назначенные номера смотри в .state/hosts.yml.',
    'ports:\n  - "127.0.0.1::22"\n  - "127.0.0.1::8080"'
  ]
}
