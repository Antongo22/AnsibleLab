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

 '01':`- hosts: localhost
  gather_facts: false
  vars:
    release: v1
  tasks:
    - ansible.builtin.debug:
        msg: "Версия {{ release }}"`,

 '02':`- hosts: localhost
  gather_facts: false
  tasks:
    - ansible.builtin.copy:
        dest: "{{ playbook_dir }}/version.txt"
        content: "v1"
        mode: "0644"
# r = 4, w = 2, x = 1
# Владелец   rw-   6 = 4 + 2
# Группа     r--   4
# Остальные  r--   4`,

 check:`ansible-playbook label.yml -e release=v2 \\
  --check \\
  --diff

# Разница, если в файле записано v1
# -v1
# +v2`,

 '03':`- hosts: localhost
  gather_facts: false
  vars:
    release: v1
  tasks:
    - ansible.builtin.file:
        path: "{{ playbook_dir }}/site"
        state: directory
        mode: "0755"
    - ansible.builtin.copy:
        dest: "{{ playbook_dir }}/site/info.txt"
        content: |
          service=api
          release={{ release }}`,

 '04':`- hosts: localhost
  gather_facts: false
  tasks:
    - ansible.builtin.copy:
        dest: "{{ playbook_dir }}/audit.env"
        content: "OLD_AUDIT=off\\nAUDIT=off\\n"
        force: false
    - ansible.builtin.lineinfile:
        path: "{{ playbook_dir }}/audit.env"
        # regexp: 'AUDIT='
        regexp: '^AUDIT='
        # regexp: '^AUDIT=off$'
        line: 'AUDIT=on'`,

 '05':`- hosts: localhost
  gather_facts: false
  vars:
    jobs:
      - {name: fast, active: true}
      - {name: slow, active: false}
      - {name: test, active: false}
  tasks:
    - ansible.builtin.debug:
        msg: "{{ item.name }}"
      loop: "{{ jobs }}"
      when: item.active`,

 '06':`{% for name in upstreams %}
{{ loop.index }}. {{ name }}
{% if debug_mode %}
  debug=on
{% endif %}
{% endfor %}
Всего узлов: {{ upstreams | length }}`,

 '07':`- hosts: localhost
  gather_facts: false
  tasks:
    - ansible.builtin.command: uname -s
      register: result
      changed_when: false
    - ansible.builtin.assert:
        that:
          - result.rc == 0
          - result.stdout != ""
          - result.stderr == ""`,

 '08':`- hosts: localhost
  gather_facts: false
  tasks:
    - ansible.builtin.copy:
        dest: "{{ playbook_dir }}/release.txt"
        content: "v2"
      notify: Сообщить о записи
    - ansible.builtin.meta: flush_handlers
  handlers:
    - name: Сообщить о записи
      ansible.builtin.debug:
        msg: "Версия обновлена"`,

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
  -f ~/.ssh/ansible_course

# Открытая часть
cat ~/.ssh/ansible_course.pub`,

 ssh:`./lab status
./lab ssh blue
hostname
exit
./lab ansible web -m ping`,

 '10':`- hosts: web
  gather_facts: false
  tasks:
    - ansible.builtin.command: hostname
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

 '12':`- hosts: web
  gather_facts: false
  become: true
  tasks:
    - ansible.builtin.file:
        path: /srv/demo
        state: directory
        owner: root
        group: root
        mode: "0755"  # rwx r-x r-x
    - ansible.builtin.copy:
        dest: /srv/demo/info.txt
        content: "v1"
        mode: "0644"  # rw- r-- r--`,

 vault:`ansible-vault create secrets.yml
head -n 1 secrets.yml
ansible-vault edit secrets.yml
ansible-vault rekey secrets.yml`,

 secrets:`# ansible-playbook vault.yml --ask-vault-pass
- hosts: blue
  gather_facts: false
  vars_files:
    - secrets.yml
  tasks:
    - ansible.builtin.assert:
        that:
          - demo_token is defined
          - demo_token is string
          - demo_token | length > 0
      no_log: true
    - ansible.builtin.debug:
        msg: "Переменная доступна"`,

 '13':`- hosts: web
  gather_facts: false
  vars:
    release: v2
  tasks:
    - ansible.builtin.uri:
        url: http://127.0.0.1:8080/status
        return_content: true
      register: page
      until: >-
        page.status == 200 and page.content | trim ==
        (inventory_hostname ~ ' ' ~ release)
      retries: 3
      delay: 2`,

 '14':`- hosts: localhost
  gather_facts: false
  vars:
    release: v1
  tasks:
    - block:
        - ansible.builtin.assert:
            that: release == "v2"
        - ansible.builtin.set_fact: {status: "OK"}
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
  gather_facts: false
  serial: 1
  order: sorted
  any_errors_fatal: true
  tasks:
    - ansible.builtin.debug:
        msg: "Проверяем {{ inventory_hostname }}"
    # На blue специально создаём ошибку
    - ansible.builtin.assert:
        that: inventory_hostname != "blue"`
}

// Each entry maps one table row to one or more lines of the full example.
// Numbers start at 1, just like line numbers in the code panel.
export const introLines={
 start:[1,2,3],
 install:[[2,3],2,3],
 project:[[1,3,6],2,5],
 yaml:[2,3,4],
 config:[[2,4],[2,4],4],
 inventory:[2,3,4],
 adhoc:[1,2,3],
 '01':[3,4,7],
 '02':[[7,8],9,[10,11]],
 check:[2,3,[6,7]],
 '03':[7,8,[12,13,14]],
 '04':[[6,10],11,12],
 '05':[11,10,12],
 '06':[2,[1,6],[3,5]],
 '07':[9,10,11],
 '08':[7,[9,10],8],
 '09':[2,3,[4,5]],
 galaxy:[1,2,3],
 keys:[1,2,3],
 ssh:[1,2,5],
 '10':[9,10,[4,11]],
 '11':[[1,2,3],[5,6],[8,9]],
 priority:[1,2,5],
 '12':[[8,9],10,14],
 vault:[1,3,4],
 secrets:[[4,5],1,12],
 '13':[8,[10,11,12],[13,14]],
 '14':[6,10,13],
 environments:[8,4,9],
 '15':[3,4,5]
}
