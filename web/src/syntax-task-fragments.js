// One illustration per page of the "В задании" group, in taskRows order.
// These are teaching fragments. They never come from the student's files.
export const taskSnippets={
 '01':[
`tasks:
  - name: Узел для проверки  # комментарий
    ansible.builtin.debug:
      msg: "На связи {{ inventory_hostname }}!"`
 ],
 '02':[
`- ansible.builtin.copy:
    src: "{{ playbook_dir }}/memo.txt"
    dest: "{{ lab_dir }}/private.txt"
    mode: "0600"

# Повтор без изменений
# localhost : ok=1 changed=0 failed=0`
 ],
 '03':[
`- ansible.builtin.file:
    path: "{{ lab_dir }}/cache"
    state: directory
    mode: "0755"
- ansible.builtin.debug:
    msg: "Папка плейбука — {{ playbook_dir }}"`,
`vars:
  app_port: 8080
tasks:
  - ansible.builtin.copy:
      dest: "{{ lab_dir }}/port.txt"
      content: "{{ app_port }}"
      mode: "0644"
# Один запуск — ./lab run 3 -e app_port=9000`
 ],
 '04':[
`# ansible.cfg
[defaults]
forks = 3

[diff]
always = False`,
`./lab config 4          # --check
./lab plan 4            # --check --diff

# Разница в опыте при always = True
-LOG=info
+LOG=debug`,
`- ansible.builtin.lineinfile:
    path: "{{ lab_dir }}/proxy.env"
    regexp: '^PROXY_PORT=.*$'
    line: "PROXY_PORT={{ app_port }}"`
 ],
 '05':[
`- ansible.builtin.debug:
    msg: "{{ item.name }}.port"
  vars:
    services:
      - {name: news, enabled: true}
      - {name: chat, enabled: false}
  loop: "{{ services }}"
  when: item.enabled`
 ],
 '06':[
`# main.yml
vars:
  upstreams: [blue, green]

# service.j2
{# Имена серверов для подключения #}
{{ upstreams | join(', ') }}`,
`# В main.yml задано debug_mode: false
{% for node in upstreams %}
{{ node }}:8080
{% endfor %}
{% if debug_mode %}
Подробный журнал включён
{% endif %}`
 ],
 '07':[
`- ansible.builtin.command: uname -s
  register: kernel
  changed_when: false
- ansible.builtin.debug:
    msg: "Оба источника совпали"
  when: kernel.stdout == ansible_facts['system']`
 ],
 '08':[
`handlers:
  - name: Сохранить копию
    ansible.builtin.copy:
      src: "{{ lab_dir }}/draft.txt"
      remote_src: true
      dest: "{{ lab_dir }}/backup.txt"

# RUNNING HANDLER [Сохранить копию]`
 ],
 '09':[
`# roles/banner/defaults/main.yml
title: DevOps

# roles/banner/templates/banner.j2
{# Заголовок из настроек роли #}
Тема занятия — {{ title }}`,
`./lab run 9 -e title=Test

# Фрагмент шаблона
{{ title }}@{{ inventory_hostname }}
# Результат на localhost
Test@localhost`
 ],
 '10':[
`- ansible.builtin.ping:
- ansible.builtin.command: hostname
  register: machine
  changed_when: false
- ansible.builtin.debug:
    msg: "Внутри контейнера — {{ machine.stdout }}"`
 ],
 '11':[
`# group_vars/web.yml
region: classroom
weight: 10
# Задача в main.yml
- ansible.builtin.copy:
    dest: /tmp/region.env
    content: |
      REGION={{ region }}`
 ],
 '12':[
`- ansible.builtin.command: id -un
  changed_when: false
  become: true
# Вывод команды — root

# Права каталога с режимом 0750
# владелец  группа  остальные
# rwx       r-x     ---`,
`- ansible.builtin.file:
    {path: /opt/demo, mode: "0750"}
  become: true
- ansible.builtin.file:
    {path: /opt/demo/note.txt, mode: "0640"}
  become: true
- ansible.builtin.command: cat /opt/demo/note.txt
  changed_when: false`
 ],
 '13':[
`- name: Обновить настройки
  become: true
  ansible.builtin.template:
    src: nginx.conf.j2
    dest: /etc/nginx/nginx.conf
  notify: Перечитать Nginx`,
`# Параметр модуля template
validate: /usr/sbin/nginx -t -c %s

# Отдельная задача
- ansible.builtin.command: pgrep -x nginx
  register: check
  changed_when: false
  failed_when: check.rc not in [0, 1]`,
`- ansible.builtin.command: pgrep -x nginx
  register: check
  changed_when: false
  failed_when: check.rc not in [0, 1]

- ansible.builtin.command: /usr/sbin/nginx
  when: check.rc == 1
- ansible.builtin.meta: flush_handlers`,
`# Перечитать конфигурацию — nginx -s reload
# nginx.conf
pid /run/nginx/nginx.pid;
events {}
http {
    server { listen 8080; }
}`,
`server {
    listen 8080;
    root /srv/www;
    location = /status {
        return 200 "ready";
    }
}`,
`location = /status {
    default_type text/plain;
    return 200 "{{ a ~ ' ' ~ b }}";
}

# Проверка внутри контейнера
# curl http://127.0.0.1:8080/status`
 ],
 '14':[
`- block:
    - ansible.builtin.assert:
        that: candidate == 'stable'
        fail_msg: "Требуется стабильная версия"
  rescue:
    - ansible.builtin.set_fact:
        verdict: "Проверка не пройдена"
# При candidate=bad в сводке rescued=1`
 ],
 '15':[
`# handlers/main.yml
- name: Перечитать Nginx
  ansible.builtin.command: /usr/sbin/nginx -s reload

# templates/index.html.j2
{# Заголовок страницы #}
<h1>Сервер {{ inventory_hostname }}</h1>`,
`- ansible.builtin.template:
    src: nginx.conf.j2
    dest: /etc/nginx/nginx.conf
  become: true

# После запроса с register: page
- ansible.builtin.debug:
    msg: "{{ page.content | trim }}"`,
`- ansible.builtin.template:
    src: nginx.conf.j2
    dest: /etc/nginx/nginx.conf
    validate: /usr/sbin/nginx -t -c %s
  notify: Перечитать Nginx`,
`- ansible.builtin.command: pgrep -x nginx
  register: proc
  changed_when: false
  failed_when: proc.rc not in [0, 1]

- ansible.builtin.command: /usr/sbin/nginx
  when: proc.rc == 1`,
`# tasks/main.yml
- ansible.builtin.meta: flush_handlers

# handlers/main.yml
- name: Перечитать Nginx
  ansible.builtin.command: /usr/sbin/nginx -s reload

# В nginx.conf — pid /run/nginx/nginx.pid;`,
`events {}
http {
    server {
        listen 8080;
        root /srv/www;
    }
}`,
`# В шаблоне nginx.conf.j2
location = /status {
    return 200 "{{ a ~ ' ' ~ b }}";
}
# При a=blue и b=v3 ответ будет «blue v3»`
 ]
}
