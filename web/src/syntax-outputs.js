// Standard output of the public examples on a fresh stand (ansible-core 2.22.1).
// Student paths and ports are illustrative. tools/test_syntax.py replays these commands.
export const syntaxOutputs={
 '01':`PLAY [Проверка цели] ***********************************************************

TASK [Показать план] ***********************************************************
ok: [localhost] => {
    "msg": "Задача backup на localhost"
}

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
 '02':[`PLAY [localhost] ***************************************************************

TASK [Сохранить результат проверки] ********************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`, `api ready`],
 '03':[`PLAY [localhost] ***************************************************************

TASK [ansible.builtin.file] ****************************************************
changed: [localhost]

TASK [ansible.builtin.copy] ****************************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=2    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`, `ZONE=east`],
 '04':['', `PLAY [localhost] ***************************************************************

TASK [ansible.builtin.lineinfile] **********************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`, `LEVEL=debug
OLD_LEVEL=warn`],
 '05':`PLAY [localhost] ***************************************************************

TASK [ansible.builtin.debug] ***************************************************
ok: [localhost] => (item={'name': 'data', 'size': 40, 'mounted': True}) => {
    "msg": "data 40 GB"
}
skipping: [localhost] => (item={'name': 'logs', 'size': 12, 'mounted': False})

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
 '06':[`PLAY [localhost] ***************************************************************

TASK [ansible.builtin.template] ************************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`, `curl
git
count=2`],
 '07':`PLAY [localhost] ***************************************************************

TASK [Gathering Facts] *********************************************************
ok: [localhost]

TASK [ansible.builtin.command] *************************************************
ok: [localhost]

TASK [ansible.builtin.assert] **************************************************
ok: [localhost] => {
    "changed": false,
    "msg": "Версия ядра совпала"
}

PLAY RECAP *********************************************************************
localhost                  : ok=3    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
 '08':`PLAY [localhost] ***************************************************************

TASK [ansible.builtin.copy] ****************************************************
changed: [localhost]

RUNNING HANDLER [Сообщить об изменении] ****************************************
ok: [localhost] => {
    "msg": "Срок хранения обновлён"
}

PLAY RECAP *********************************************************************
localhost                  : ok=2    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
 '09':[`PLAY [localhost] ***************************************************************

TASK [retention : Настроить хранение копий] ************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`, `KEEP_DAYS=7`],
 '10':[`blue    SSH localhost:50001  HTTP http://127.0.0.1:51001/
green   SSH localhost:50002  HTTP http://127.0.0.1:51002/
HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.
blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
green | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`, `PLAY [web] *********************************************************************

TASK [ansible.builtin.ping] ****************************************************
ok: [blue]
ok: [green]

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "blue → online"
}
ok: [green] => {
    "msg": "green → online"
}

PLAY RECAP *********************************************************************
blue                       : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`],
 '11':[`blue    SSH localhost:50001  HTTP http://127.0.0.1:51001/
green   SSH localhost:50002  HTTP http://127.0.0.1:51002/
HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.
blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
green | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`, `PLAY [web] *********************************************************************

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "blue REGION=classroom WEIGHT=10"
}
ok: [green] => {
    "msg": "green REGION=classroom WEIGHT=30"
}

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`],
 '12':[`blue    SSH localhost:50001  HTTP http://127.0.0.1:51001/
green   SSH localhost:50002  HTTP http://127.0.0.1:51002/
HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.
blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
green | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`, `PLAY [web] *********************************************************************

TASK [ansible.builtin.stat] ****************************************************
ok: [blue]
ok: [green]

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "Владелец student Права 2755"
}
ok: [green] => {
    "msg": "Владелец student Права 2755"
}

PLAY RECAP *********************************************************************
blue                       : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`],
 '13':`PLAY [localhost] ***************************************************************

TASK [ansible.builtin.uri] *****************************************************
ok: [localhost]

TASK [debug] *******************************************************************
ok: [localhost] => {
    "msg": "ready"
}

PLAY RECAP *********************************************************************
localhost                  : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
 '14':`PLAY [localhost] ***************************************************************

TASK [ansible.builtin.assert] **************************************************
[ERROR]: Task failed: Action failed: Assertion failed
Origin: /home/student/AnsibleLab/examples/syntax/14/example.yml:7:11

5   tasks:
6     - block:
7         - ansible.builtin.assert: {that: replicas >= 2}
            ^ column 11

fatal: [localhost]: FAILED! => {
    "assertion": "replicas >= 2",
    "changed": false,
    "evaluated_to": false,
    "msg": "Assertion failed"
}

TASK [ansible.builtin.set_fact] ************************************************
ok: [localhost]

TASK [ansible.builtin.debug] ***************************************************
ok: [localhost] => {
    "level": "warning"
}

PLAY RECAP *********************************************************************
localhost                  : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=1    ignored=0`,
 '15':[`blue    SSH localhost:50001  HTTP http://127.0.0.1:51001/
green   SSH localhost:50002  HTTP http://127.0.0.1:51002/
HTTP начнёт отвечать после запуска Nginx в уроке 13 или 15.
green | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
blue | SUCCESS => {
    "changed": false,
    "ping": "pong"
}`, `PLAY [web] *********************************************************************

TASK [report : ansible.builtin.debug] ******************************************
ok: [blue] => {
    "msg": "blue В партии 1"
}

TASK [report : ansible.builtin.assert] *****************************************
ok: [blue] => {
    "changed": false,
    "msg": "All assertions passed"
}

PLAY [web] *********************************************************************

TASK [report : ansible.builtin.debug] ******************************************
ok: [green] => {
    "msg": "green В партии 1"
}

TASK [report : ansible.builtin.assert] *****************************************
ok: [green] => {
    "changed": false,
    "msg": "All assertions passed"
}

PLAY RECAP *********************************************************************
blue                       : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`],
 'adhoc':`blue | SUCCESS => {
    "changed": false,
    "ping": "ready"
}`,
 'check':`PLAY [blue] ********************************************************************

TASK [Записать учебную версию] *************************************************
--- before
+++ after: /home/student/AnsibleLab/examples/intro/label.txt
@@ -0,0 +1 @@
+v2

changed: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
 'config':`COLLECTIONS_PATHS(/home/student/AnsibleLab/examples/intro/ansible.cfg) = ['/home/student/AnsibleLab/examples/intro/collections']
CONFIG_FILE() = /home/student/AnsibleLab/examples/intro/ansible.cfg
DEFAULT_FORKS(env: ANSIBLE_FORKS) = 2
DEFAULT_HOST_LIST(/home/student/AnsibleLab/examples/intro/ansible.cfg) = ['/home/student/AnsibleLab/examples/intro/inventory.yml']
DEFAULT_TIMEOUT(/home/student/AnsibleLab/examples/intro/ansible.cfg) = 10
HOST_KEY_CHECKING(/home/student/AnsibleLab/examples/intro/ansible.cfg) = True

GALAXY_SERVERS:


CONNECTION:
==========

ssh:
___
host_key_checking(/home/student/AnsibleLab/examples/intro/ansible.cfg) = True
timeout(/home/student/AnsibleLab/examples/intro/ansible.cfg) = 10`,
 'environments':`playbook: site.yml

  play #1 (all): all	TAGS: []
    pattern: ['all']
    hosts (1):
      demo-node`,
 'galaxy':`- name: Copy files to remote locations
  copy:
      attributes:            # The attributes the resulting filesystem object
                             # should have. To get
                             # supported flags
                             # look at the man
                             # page for \`chattr'
                             # on the target
                             # system. This string
                             # should contain the
                             # attributes in the
                             # same order as the
                             # one displayed by
                             # \`lsattr'. The \`='
                             # operator is assumed
                             # as default,
                             # otherwise \`+' or
                             # \`-' operators need
                             # to be included in
                             # the string.
      backup:                # Create a backup file including the timestamp
                             # information so you
                             # can get the
                             # original file back
                             # if you somehow
                             # clobbered it
                             # incorrectly.
      checksum:              # SHA1 checksum of the file being transferred. Used
                             # to validate that
                             # the copy of the
                             # file was
                             # successful. If this
                             # is not provided,
                             # ansible will use
                             # the local
                             # calculated checksum
                             # of the src file.
      content:               # When used instead of \`src', sets the contents of a
                             # file directly to
                             # the specified
                             # value. Works only
                             # when \`dest' is a
                             # file. Creates the
                             # file if it does not
                             # exist. For advanced
                             # formatting or if
                             # \`content' contains
                             # a variable, use the
                             # [ansible.builtin.template]
                             # module.
      decrypt:               # This option controls the auto-decryption of source
                             # files using vault.
      dest:                  # (required) Remote absolute path where the file
                             # should be copied
                             # to. If \`src' is a
                             # directory, this
                             # must be a directory
                             # too. If \`dest' is a
                             # non-existent path
                             # and if either
                             # \`dest' ends with
                             # \`/' or \`src' is a
                             # directory, \`dest'
                             # is created. If
                             # \`dest' is a
                             # relative path, the
                             # starting directory
                             # is determined by
                             # the remote host. If
                             # \`src' and \`dest'
                             # are files, the
                             # parent directory of
                             # \`dest' is not
                             # created and the
                             # task fails if it
                             # does not already
                             # exist.
      directory_mode:        # Set the access permissions of newly created
                             # directories to the
                             # given mode.
                             # Permissions on
                             # existing
                             # directories do not
                             # change. See \`mode'
                             # for the syntax of
                             # accepted values.
                             # The target system's
                             # defaults determine
                             # permissions when
                             # this parameter is
                             # not set.
      follow:                # This flag indicates that filesystem links in the
                             # destination, if
                             # they exist, should
                             # be followed.
      force:                 # Influence whether the remote file must always be
                             # replaced. If
                             # \`true', the remote
                             # file will be
                             # replaced when
                             # contents are
                             # different than the
                             # source. If \`false',
                             # the file will only
                             # be transferred if
                             # the destination
                             # does not exist.
      group:                 # Name of the group that should own the filesystem
                             # object, as would be
                             # fed to \`chown'.
                             # When left
                             # unspecified, it
                             # uses the current
                             # group of the
                             # current user unless
                             # you are root, in
                             # which case it can
                             # preserve the
                             # previous ownership.
                             # Specifying a
                             # numeric group name
                             # (for example,
                             # "1000") will be
                             # assumed to be a
                             # group ID (GID) and
                             # not a group name.
                             # To prevent
                             # confusion, avoid
                             # using purely
                             # numeric group
                             # names.
      local_follow:          # This flag indicates that filesystem links in the
                             # source tree, if
                             # they exist, should
                             # be followed.
      mode:                  # The permissions of the destination file or
                             # directory. For
                             # those used to
                             # \`/usr/bin/chmod'
                             # remember that modes
                             # are actually octal
                             # numbers. You must
                             # either add a
                             # leading zero so
                             # that Ansible's YAML
                             # parser knows it is
                             # an octal number
                             # (like \`0644' or
                             # \`01777') or quote
                             # it (like \`'644'' or
                             # \`'1777'') so
                             # Ansible receives a
                             # string and can do
                             # its own conversion
                             # from string into
                             # number. Giving
                             # Ansible a number
                             # without following
                             # one of these rules
                             # will end up with a
                             # decimal number
                             # which will have
                             # unexpected results.
                             # As of Ansible 1.8,
                             # the mode may be
                             # specified as a
                             # symbolic mode (for
                             # example, \`u+rwx' or
                             # \`u=rw,g=r,o=r'). As
                             # of Ansible 2.3, the
                             # mode may also be
                             # the special string
                             # \`preserve'.
                             # \`preserve' means
                             # that the file will
                             # be given the same
                             # permissions as the
                             # source file. When
                             # doing a recursive
                             # copy, see also
                             # \`directory_mode'.
                             # If \`mode' is not
                             # specified and the
                             # destination file
                             # *does not* exist,
                             # the default \`umask'
                             # on the system will
                             # be used when
                             # setting the mode
                             # for the newly
                             # created file. If
                             # \`mode' is not
                             # specified and the
                             # destination file
                             # *does* exist, the
                             # mode of the
                             # existing file will
                             # be used. Specifying
                             # \`mode' is the best
                             # way to ensure files
                             # are created with
                             # the correct
                             # permissions. See
                             # CVE-2020-1736 for
                             # further details.
      owner:                 # Name of the user that should own the filesystem
                             # object, as would be
                             # fed to \`chown'.
                             # When left
                             # unspecified, it
                             # uses the current
                             # user unless you are
                             # root, in which case
                             # it can preserve the
                             # previous ownership.
                             # Specifying a
                             # numeric username
                             # (for example,
                             # "1000") will be
                             # assumed to be a
                             # user ID (UID) and
                             # not a username. To
                             # prevent confusion,
                             # avoid using purely
                             # numeric usernames.
      remote_src:            # Influence whether \`src' needs to be transferred or
                             # already is present
                             # remotely. If
                             # \`false', it will
                             # search for \`src' on
                             # the controller
                             # node. If \`true', it
                             # will search for
                             # \`src' on the
                             # managed (remote)
                             # node. \`remote_src'
                             # supports recursive
                             # copying as of
                             # version 2.8.
                             # \`remote_src' only
                             # works with
                             # \`mode=preserve' as
                             # of version 2.6.
                             # Auto-decryption of
                             # files does not work
                             # when
                             # \`remote_src=yes'.
      selevel:               # The level part of the SELinux filesystem object
                             # context. This is
                             # the MLS/MCS
                             # attribute,
                             # sometimes known as
                             # the \`range'. When
                             # set to \`_default',
                             # it will use the
                             # \`level' portion of
                             # the policy if
                             # available.
      serole:                # The role part of the SELinux filesystem object
                             # context. When set
                             # to \`_default', it
                             # will use the \`role'
                             # portion of the
                             # policy if
                             # available.
      setype:                # The type part of the SELinux filesystem object
                             # context. When set
                             # to \`_default', it
                             # will use the \`type'
                             # portion of the
                             # policy if
                             # available.
      seuser:                # The user part of the SELinux filesystem object
                             # context. By default
                             # it uses the
                             # \`system' policy,
                             # where applicable.
                             # When set to
                             # \`_default', it will
                             # use the \`user'
                             # portion of the
                             # policy if
                             # available.
      src:                   # Local path to a file to copy to the remote server.
                             # This can be
                             # absolute or
                             # relative. If path
                             # is a directory, it
                             # is copied
                             # recursively. In
                             # this case, if path
                             # ends with \`/', only
                             # inside contents of
                             # that directory are
                             # copied to
                             # destination.
                             # Otherwise, if it
                             # does not end with
                             # \`/', the directory
                             # itself with all
                             # contents is copied.
                             # This behavior is
                             # similar to the
                             # \`rsync' command
                             # line tool.
      unsafe_writes:         # Influence when to use atomic operation to prevent
                             # data corruption or
                             # inconsistent reads
                             # from the target
                             # filesystem object.
                             # By default this
                             # module uses atomic
                             # operations to
                             # prevent data
                             # corruption or
                             # inconsistent reads
                             # from the target
                             # filesystem objects,
                             # but sometimes
                             # systems are
                             # configured or just
                             # broken in ways that
                             # prevent this. One
                             # example is docker
                             # mounted filesystem
                             # objects, which
                             # cannot be updated
                             # atomically from
                             # inside the
                             # container and can
                             # only be written in
                             # an unsafe manner.
                             # This option allows
                             # Ansible to fall
                             # back to unsafe
                             # methods of updating
                             # filesystem objects
                             # when atomic
                             # operations fail
                             # (however, it
                             # doesn't force
                             # Ansible to perform
                             # unsafe writes).
                             # IMPORTANT! Unsafe
                             # writes are subject
                             # to race conditions
                             # and can lead to
                             # data corruption.
      validate:              # The validation command to run before copying the
                             # updated file into
                             # the final
                             # destination. A
                             # temporary file path
                             # is used to
                             # validate, passed in
                             # through \`%s' which
                             # must be present as
                             # in the examples
                             # below. Also, the
                             # command is passed
                             # securely so shell
                             # features such as
                             # expansion and pipes
                             # will not work. For
                             # an example on how
                             # to handle more
                             # complex validation
                             # than what this
                             # option provides,
                             # see handling
                             # complex validation.`,
 'install':`Name: ansible-core
Version: 2.22.1
Summary: Radically simple IT automation
Home-page: https://ansible.com/
Author: Ansible Project
Author-email:
License-Expression: GPL-3.0-or-later
Location: /home/student/AnsibleLab/.venv/lib/python3.14/site-packages
Requires: cryptography, jinja2, packaging, PyYAML, resolvelib
Required-by:`,
 'inventory':`@web:
  |--blue
  |--green`,
 'keys':`ssh-ed25519`,
 'priority':`PLAY [web] *********************************************************************

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "blue → 50"
}
ok: [green] => {
    "msg": "green → 50"
}

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
green                      : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
 'project':[`/home/student/AnsibleLab/examples/intro`, `hello.yml
screen.yml`],
 'secrets':`blue | SUCCESS => {
    "changed": false,
    "msg": "All assertions passed"
}`,
 'ssh':`port 2222`,
 'start':`PLAY [web] *********************************************************************

TASK [Подписать узел] **********************************************************
ok: [blue] => {
    "msg": "Узел blue"
}

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
 'vault':`usage: ansible-vault encrypt_string [-h] [--vault-id VAULT_IDS] [-J |
                                    --vault-password-file VAULT_PASSWORD_FILES]
                                    [-v] [--output OUTPUT_FILE]
                                    [--encrypt-vault-id ENCRYPT_VAULT_ID] [-p]
                                    [--show-input] [-n ENCRYPT_STRING_NAMES]
                                    [--stdin-name ENCRYPT_STRING_STDIN_NAME]
                                    [string_to_encrypt ...]

positional arguments:
  string_to_encrypt     String to encrypt

options:
  -h, --help            show this help message and exit
  --vault-id VAULT_IDS  the vault identity to use. This argument may be
                        specified multiple times.
  -J, --ask-vault-password, --ask-vault-pass
                        ask for vault password
  --vault-password-file, --vault-pass-file VAULT_PASSWORD_FILES
                        vault password file
  -v, --verbose         Causes Ansible to print more debug messages. Adding
                        multiple -v will increase the verbosity, the builtin
                        plugins currently evaluate up to -vvvvvv. A reasonable
                        level to start is -vvv, connection debugging might
                        require -vvvv. This argument may be specified multiple
                        times.
  --output OUTPUT_FILE  output file name for encrypt or decrypt; use - for
                        stdout
  --encrypt-vault-id ENCRYPT_VAULT_ID
                        the vault id used to encrypt (required if more than
                        one vault-id is provided)
  -p, --prompt          Prompt for the string to encrypt
  --show-input          Do not hide input when prompted for the string to
                        encrypt
  -n, --name ENCRYPT_STRING_NAMES
                        Specify the variable name. This argument may be
                        specified multiple times.
  --stdin-name ENCRYPT_STRING_STDIN_NAME
                        Specify the variable name for stdin`,
 'yaml':`PLAY [localhost] ***************************************************************

TASK [Показать версию] *********************************************************
ok: [localhost] => {
    "msg": "Версия v2"
}

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`,
}
