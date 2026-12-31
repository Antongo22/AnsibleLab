// A row refers to one or more 1-based line numbers in the entire teaching example.
// Reuse the same source when moving between explanations of the same file.
const page=(label,text,lines)=>({label,text,lines})

const port=`- hosts: localhost
  vars:
    lab_dir: "{{ playbook_dir }}"
    app_port: 8080
  tasks:
    - ansible.builtin.file:
        path: "{{ lab_dir }}/cache"
        state: directory
        mode: "0755"
    - ansible.builtin.copy:
        dest: "{{ lab_dir }}/cache/port.txt"
        content: "PORT={{ app_port }}"
        mode: "0644"
# ansible-playbook port.yml -e app_port=9000`

const nodes=`{# Файл nodes.j2 получает переменные из плейбука
   upstreams: [blue, green]
   debug_mode: false
#}
{% for node in upstreams %}
server {{ node }}:8080
{% endfor %}
{% if debug_mode %}
Подробный журнал включён
{% endif %}`

const banner=`{# roles/banner/templates/card.j2
   В roles/banner/defaults/main.yml задано
   title: DevOps

   При запуске ./lab run 9 -e title=Test
   на localhost получится Test@localhost
#}
{{ title }}@{{ inventory_hostname }}`

const permissions=`- hosts: web
  tasks:
    - ansible.builtin.command: id -un
      become: true
      changed_when: false
    - ansible.builtin.file:
        path: /tmp/shelf
        state: directory
        mode: "0750"  # rwx / r-x / ---
    - ansible.builtin.copy:
        dest: /tmp/shelf/note
        content: "Demo"
        mode: "0640"
    - ansible.builtin.command: cat /tmp/shelf/note`

// A role's tasks file and its handler are separate files. The process check
// only reads the state here. The next play demonstrates starting a service.
const configure=`- ansible.builtin.command: pgrep -x nginx
  register: check
  changed_when: false
  failed_when: check.rc not in [0, 1]

- ansible.builtin.template:
    src: nginx.conf.j2
    dest: /etc/nginx/nginx.conf
    validate: /usr/sbin/nginx -t -c %s
  become: true
  notify: Перечитать Nginx`

const start=`- hosts: web
  become: true
  tasks:
    - ansible.builtin.command: pgrep -x nginx
      register: check
      changed_when: false
      failed_when: check.rc not in [0, 1]
    - ansible.builtin.command: /usr/sbin/nginx
      when: check.rc == 1
      notify: Проверить запуск
    - ansible.builtin.meta: flush_handlers
  handlers:
    - name: Проверить запуск
      ansible.builtin.command: pgrep -x nginx`

const nginx=`{% set a, b = 'demo', 'v3' %}
pid /run/nginx/nginx.pid;
events {}
http {
    server {
        listen 8080;
        root /srv/www;
        location = /status {
            default_type text/plain;
            return 200 "{{ a ~ ' ' ~ b }}";
        }
    }
}
# nginx -s reload && curl 127.0.0.1:8080/status`

export const taskSnippets={
 '01':[
  page('node.yml',`- hosts: localhost
  gather_facts: false
  tasks:
    - name: Узел для проверки  # комментарий
      ansible.builtin.debug:
        msg: "На связи {{ inventory_hostname }}!"`,
   [4,[3,4,5,6],6,6])
 ],
 '02':[
  page('memo.yml',`- hosts: localhost
  gather_facts: false
  vars:
    lab_dir: "{{ playbook_dir }}"
  tasks:
    - ansible.builtin.copy:
        dest: "{{ lab_dir }}/memo.txt"
        content: "Папка — {{ playbook_dir }}"
        mode: "0600"
# При повторном запуске без изменений
# localhost : ok=1 changed=0 failed=0`,
   [7,[4,8],9,11])
 ],
 '03':[
  page('port.yml',port,[[7,11],3,9]),
  page('port.yml',port,[13,[4,12],14])
 ],
 '04':[
  page('ansible.cfg',`[defaults]
forks = 3

[diff]
always = False`,
   [1,2,4,5]),
  page('Терминал',`./lab config 4
./lab plan 4  # --check --diff

# Разница в опыте с LOG при always = True
# -LOG=info
# +LOG=debug`,
   [1,2,2,[5,6]]),
  page('proxy.yml',`- hosts: localhost
  vars:
    app_port: 8080
  tasks:
    - ansible.builtin.lineinfile:
        path: "{{ playbook_dir }}/proxy.env"
        create: true
        regexp: '^PROXY_PORT=.*$'
        line: "PROXY_PORT={{ app_port }}"`,
   [8,8,9,[3,9]])
 ],
 '05':[
  page('services.yml',`- hosts: localhost
  gather_facts: false
  vars:
    services:
      - {name: news, enabled: true}
      - {name: chat, enabled: false}
  tasks:
    - ansible.builtin.debug:
        msg: "{{ item.name }}.port"
      loop: "{{ services }}"
      when: item.enabled`,
   [[4,5,6],[5,6,11],11,9])
 ],
 '06':[
  page('nodes.j2',nodes,[[1,2,3,4],1,2]),
  page('nodes.j2',nodes,[[5,6,7],[3,8,9,10]])
 ],
 '07':[
  page('kernel.yml',`- hosts: localhost
  gather_facts: true
  tasks:
    - ansible.builtin.command: uname -s
      register: kernel
      changed_when: false
    - ansible.builtin.debug:
        msg: "Оба источника совпали"
      when: kernel.stdout == ansible_facts['system']`,
   [4,[2,9],[5,9],9])
 ],
 '08':[
  page('draft.yml',`- hosts: localhost
  tasks:
    - ansible.builtin.copy:
        dest: "{{ playbook_dir }}/draft.txt"
        content: "Версия 2"
      notify: Сохранить копию
  handlers:
    - name: Сохранить копию
      ansible.builtin.copy:
        src: "{{ playbook_dir }}/draft.txt"
        remote_src: true
        dest: "{{ playbook_dir }}/backup.txt"
# В журнале при изменении файла
# RUNNING HANDLER [Сохранить копию]`,
   [10,11,12,[6,8,14]])
 ],
 '09':[
  page('roles/banner/templates/card.j2',banner,[[1,7],[1,2],3]),
  page('roles/banner/templates/card.j2',banner,[[5,6],8])
 ],
 '10':[
  page('machine.yml',`- hosts: web
  gather_facts: false
  tasks:
    - ansible.builtin.ping:
    - ansible.builtin.command: hostname
      register: machine
      changed_when: false
    - ansible.builtin.debug:
        msg: "Имя в Linux — {{ machine.stdout }}"`,
   [4,5,6,[6,9]])
 ],
 '11':[
  page('region.yml',`# В group_vars/web.yml заданы
# region: classroom
# weight: 10
# В host_vars/green.yml задано
# weight: 30
- hosts: web
  gather_facts: false
  tasks:
    - ansible.builtin.copy:
        dest: /home/student/region.env
        content: |
          REGION={{ region }}
          WEIGHT={{ weight }}`,
   [2,3,[11,12,13],[2,12]])
 ],
 '12':[
  page('shelf.yml',permissions,[3,9,4]),
  page('shelf.yml',permissions,[9,13,14])
 ],
 '13':[
  page('roles/demo/tasks/main.yml',configure,[10,7,8,11]),
  page('roles/demo/tasks/main.yml',configure,[9,9,1,4]),
  page('start.yml',start,[7,[8,9],11]),
  page('nginx.conf.j2',nginx,[14,2,3,[4,5,12,13]]),
  page('nginx.conf.j2',nginx,[6,7,8,10]),
  page('nginx.conf.j2',nginx,[[1,10],9,14])
 ],
 '14':[
  page('candidate.yml',`- hosts: localhost
  vars:
    candidate: preview
  tasks:
    - block:
        - ansible.builtin.assert:
            that: candidate == 'stable'
            fail_msg: "Требуется стабильная версия"
      rescue:
        - ansible.builtin.set_fact:
            verdict: "Проверка не пройдена"
# Для preview в сводке будет rescued=1`,
   [[3,7],8,11,[9,12]])
 ],
 '15':[
  page('roles/demo/templates/index.html.j2',`{# roles/demo/templates/index.html.j2
   Обработчик роли описан в файле
   roles/demo/handlers/main.yml
#}
<h1>Сервер {{ inventory_hostname }}</h1>`,
   [[1,4],3,1,5]),
  page('roles/demo/tasks/status.yml',`- ansible.builtin.template:
    src: nginx.conf.j2
    dest: /etc/nginx/nginx.conf
  become: true
- ansible.builtin.uri:
    url: http://127.0.0.1:8080/status
    return_content: true
  register: page
- ansible.builtin.debug:
    msg: "{{ page.content | trim }}"`,
   [[7,8,10],4,2,3]),
  page('roles/demo/tasks/main.yml',configure,[11,9,9]),
  page('start.yml',start,[4,7,7,[8,9]]),
  page('reload.yml',`- hosts: web
  become: true
  tasks:
    - ansible.builtin.template:
        src: nginx.conf.j2
        dest: /etc/nginx/nginx.conf
      notify: Перечитать Nginx
    - ansible.builtin.meta: flush_handlers
  handlers:
    - name: Перечитать Nginx
      ansible.builtin.command: nginx -s reload
# В nginx.conf задано pid /run/nginx/nginx.pid;`,
   [[7,8],[10,11],12]),
  page('nginx.conf.j2',nginx,[3,[4,5,12,13],6,7]),
  page('nginx.conf.j2',nginx,[8,10,[1,10]])
 ]
}
