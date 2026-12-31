// Each introductory table uses its own names, separate from the runnable exercise.
export const introSnippets={
 start:`TASK [Записать страницу v2]
changed: [blue]
ok: [green]`,

 install:`cd ~/AnsibleLab
./lab doctor
./lab web
# Открой http://127.0.0.1:8765/`,

 project:`pwd
cd examples/intro
pwd
cat screen.yml
cd ../..
pwd`,

 yaml:`app:
  name: api
  ports: [8080, 9000]
  enabled: true`,

 config:`# В ansible.cfg задано forks = 5
ansible-config dump --only-changed

ANSIBLE_FORKS=2 ansible-config dump --only-changed
# DEFAULT_FORKS(env: ANSIBLE_FORKS) = 2`,

 inventory:`ansible-playbook hello.yml \\
  -i inventory.yml \\
  --limit blue \\
  --list-hosts`,

 adhoc:`ansible blue \\
  -m command \\
  -a "uname -s"`,

 '01':`vars:
  release: v1
tasks:
  - ansible.builtin.debug:
      msg: "Версия {{ release }}"`,

 '02':`mode: "0644"
# r = 4, w = 2, x = 1
# Владелец   rw-   6 = 4 + 2
# Группа     r--   4
# Остальные  r--   4`,

 check:`ansible-playbook label.yml -e release=v2 \\
  --check --diff

@@ -1 +1 @@
-v1
+v2`,

 '03':`- ansible.builtin.file:
    path: "{{ playbook_dir }}/site"
    state: directory
    mode: "0755"
- ansible.builtin.copy:
    dest: "{{ playbook_dir }}/site/info.txt"
    content: |
      service=api
      release=v1`,

 '04':`# Строки файла до замены
# OLD_AUDIT=off
# AUDIT=off

# Какое правило найдёт ключ и после замены?
# regexp: 'AUDIT='
regexp: '^AUDIT='
# regexp: '^AUDIT=off$'
line: 'AUDIT=on'`,

 '05':`- ansible.builtin.debug:
    msg: "{{ item.name }}"
  loop:
    - {name: fast, active: true}
    - {name: slow, active: false}
    - {name: test, active: false}
  when: item.active`,

 '06':`{% for name in upstreams %}
{{ loop.index }}. {{ name }}
{% if debug_mode %}
  debug=on
{% endif %}
{% endfor %}
Всего узлов: {{ upstreams | length }}`,

 '07':`- ansible.builtin.command: uname -s
  register: result
  changed_when: false
- ansible.builtin.assert:
    that:
      - result.rc == 0
      - result.stdout != ""
      - result.stderr == ""`,

 '08':`tasks:
  - ansible.builtin.copy:
      dest: "{{ playbook_dir }}/release.txt"
      content: "v2"
    notify: Сообщить о записи
  - ansible.builtin.meta: flush_handlers
handlers:
  - name: Сообщить о записи
    ansible.builtin.debug: {msg: "Версия обновлена"}`,

 '09':`roles/banner/
├── defaults/main.yml
├── tasks/main.yml
└── templates/
    └── banner.j2`,

 galaxy:`ansible-galaxy collection install \\
  -r requirements.yml \\
  -p ./collections
ansible-doc -s community.general.ini_file`,

 keys:`ssh-keygen -t ed25519 \\
  -C "ansible-class" \\
  -f ~/.ssh/ansible_class

# Открытая часть
cat ~/.ssh/ansible_class.pub`,

 ssh:`./lab status
./lab ssh blue
hostname
exit
./lab ansible web -m ping`,

 '10':`- ansible.builtin.command: hostname
  register: machine
  changed_when: false
- ansible.builtin.debug:
    msg: |
      Цель: {{ inventory_hostname }}
      Адрес: {{ ansible_host }}
      В Linux: {{ machine.stdout }}`,

 '11':`# group_vars/web.yml
region: classroom
weight: 10
---
# host_vars/green.yml
weight: 30
---
# host_vars/blue.yml
{}`,

 priority:`ansible-playbook override.yml -e weight=50
ansible-playbook override.yml -e '{"weight":50}'

# Преобразование в задаче debug
# msg: "{{ weight | int + 1 }}"`,

 '12':`- ansible.builtin.file:
    path: /srv/demo
    state: directory
    owner: root
    group: root
    mode: "0755"
# Права после записи файла с mode: "0644"
# drwxr-xr-x  root  root  /srv/demo
# -rw-r--r--  root  root  /srv/demo/info.txt`,

 vault:`ansible-vault create secrets.yml
head -n 1 secrets.yml
ansible-vault edit secrets.yml
ansible-vault rekey secrets.yml`,

 secrets:`# ansible-playbook vault.yml --ask-vault-pass
vars_files:
  - secrets.yml
tasks:
  - ansible.builtin.assert:
      that: demo_token | length > 0
    no_log: true`,

 '13':`- ansible.builtin.uri:
    url: http://127.0.0.1:8080/status
    return_content: true
  register: page
  until: >-
    page.status == 200 and page.content | trim ==
    (inventory_hostname ~ ' ' ~ release)
  retries: 3
  delay: 2`,

 '14':`- block:
    - ansible.builtin.assert:
        that: release == "v2"
    - ansible.builtin.set_fact: {status: "Готово"}
  rescue:
    - ansible.builtin.set_fact:
        status: "{{ ansible_failed_result.msg }}"
  always:
    - ansible.builtin.debug: {var: status}`,

 environments:`# inventories/demo/hosts.yml
all:
  vars:
    stage: demo
  hosts:
    demo-node: {}

# ansible-playbook -i inventories/demo \\
#   site.yml -e release=v2`,

 '15':`- hosts: web
  serial: 1
  order: sorted
  any_errors_fatal: true
  roles:
    - monitoring`
}
