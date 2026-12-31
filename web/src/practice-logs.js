// Complete logs for the practice commands. The card itself shows the file,
// message or decision to compare before opening the transcript.
// Reuse the identical commands in the lecture and syntax panels.
import {introOutputs} from './intro-outputs.js'
import {syntaxOutputs} from './syntax-outputs.js'

const step=(command,output)=>({command,output})
const intro=new Map(Object.values(introOutputs).flat().map(record=>[record.command,record]))
const writeNotice=step('ansible-playbook notice.yml',`PLAY [localhost] ***************************************************************

TASK [Записать версию сервиса] *************************************************
changed: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`)
const plan=intro.get('ansible-playbook label.yml --check --diff -e release=v2')
const readLabel=version=>step('cat label.txt',version)
const runLabel=plan.command.replace(' --check','')
const docs='ansible-doc -s '
const tasks={
 yaml:[
  [intro.get('ansible-playbook screen.yml')],
  [step('ansible-playbook screen.yml',`[ERROR]: conflicting action statements: ansible.builtin.debug, msg
Origin: /Users/student/AnsibleLab/examples/intro/screen.yml:6:7

4     release: v1
5   tasks:
6     - name: Показать версию
        ^ column 7`)],
  [intro.get('ansible-playbook screen.yml -e release=v2')]
 ],
 inventory:[
  [step('ansible-playbook hello.yml --list-hosts',`playbook: hello.yml

  play #1 (web): web	TAGS: []
    pattern: ['web']
    hosts (2):
      blue
      green`)],
  [step('ansible-playbook hello.yml --list-hosts --limit blue',`playbook: hello.yml

  play #1 (web): web	TAGS: []
    pattern: ['web']
    hosts (1):
      blue`)],
  [step('ansible-playbook hello.yml --list-hosts --limit red',`[WARNING]: Could not match supplied host pattern, ignoring: red
[ERROR]: Specified inventory, host pattern and/or --limit leaves us with no hosts to target.`)]
 ],
 check:[
  [plan,readLabel('v1')],
  [step(runLabel,plan.output),readLabel('v2')],
  [step('ansible-playbook label.yml --diff -e release=v2',`PLAY [blue] ********************************************************************

TASK [Записать учебную версию] *************************************************
ok: [blue]

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`),readLabel('v2')]
 ],
 repeat:[
  [writeNotice],
  [step('ansible-playbook notice.yml',`PLAY [localhost] ***************************************************************

TASK [Записать версию сервиса] *************************************************
ok: [localhost]

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`)],
  [writeNotice]
 ],
 galaxy:[
  [step(docs+'ansible.builtin.copy',syntaxOutputs.galaxy)],
  [step('ansible-doc -s community.general.ini_file',`[WARNING]: community.general.ini_file was not found`)],
  [step('ansible-doc -s community.general.ini_file',`- name: Tweak settings in INI files
  ini_file:
      allow_no_value:        # Allow option without value and without '=' symbol.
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
      create:                # If set to \`false', the module fails if the file
                             # does not already
                             # exist. By default
                             # it creates the file
                             # if it is missing.
      exclusive:             # If set to \`true' (default), all matching \`option'
                             # lines are removed
                             # when
                             # \`state=absent', or
                             # replaced when
                             # \`state=present'. If
                             # set to \`false',
                             # only the specified
                             # \`value'/\`values'
                             # are added when
                             # \`state=present', or
                             # removed when
                             # \`state=absent', and
                             # existing ones are
                             # not modified.
      follow:                # This flag indicates that filesystem links, if they
                             # exist, should be
                             # followed.
                             # \`follow=true' can
                             # modify \`path' when
                             # combined with
                             # parameters such as
                             # \`mode'.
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
      ignore_spaces:         # Do not change a line if doing so would only add or
                             # remove spaces
                             # before or after the
                             # \`=' symbol.
      mode:                  # The permissions the resulting filesystem object
                             # should have. For
                             # those used to
                             # \`/usr/bin/chmod'
                             # remember that modes
                             # are actually octal
                             # numbers. You must
                             # give Ansible enough
                             # information to
                             # parse them
                             # correctly. For
                             # consistent results,
                             # quote octal numbers
                             # (for example,
                             # \`'644'' or
                             # \`'1777'') so
                             # Ansible receives a
                             # string and can do
                             # its own conversion
                             # from string into
                             # number. Adding a
                             # leading zero (for
                             # example, \`0755')
                             # works sometimes,
                             # but can fail in
                             # loops and some
                             # other
                             # circumstances.
                             # Giving Ansible a
                             # number without
                             # following either of
                             # these rules will
                             # end up with a
                             # decimal number
                             # which will have
                             # unexpected results.
                             # As of Ansible 1.8,
                             # the mode may be
                             # specified as a
                             # symbolic mode (for
                             # example, \`u+rwx' or
                             # \`u=rw,g=r,o=r'). If
                             # \`mode' is not
                             # specified and the
                             # destination
                             # filesystem object
                             # *does not* exist,
                             # the default \`umask'
                             # on the system will
                             # be used when
                             # setting the mode
                             # for the newly
                             # created filesystem
                             # object. If \`mode'
                             # is not specified
                             # and the destination
                             # filesystem object
                             # *does* exist, the
                             # mode of the
                             # existing filesystem
                             # object will be
                             # used. Specifying
                             # \`mode' is the best
                             # way to ensure
                             # filesystem objects
                             # are created with
                             # the correct
                             # permissions. See
                             # CVE-2020-1736 for
                             # further details.
      modify_inactive_option:   # By default the module replaces a commented line
                             # that matches the
                             # given option. Set
                             # this option to
                             # \`false' to avoid
                             # this. This is
                             # useful when you
                             # want to keep
                             # commented example
                             # \`key=value' pairs
                             # for documentation
                             # purposes.
      no_extra_spaces:       # Do not insert spaces before and after '=' symbol.
      option:                # If set (required for changing a \`value'), this is
                             # the name of the
                             # option. May be
                             # omitted if
                             # adding/removing a
                             # whole \`section'.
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
      path:                  # (required) Path to the INI-style file; this file
                             # is created if
                             # required.
      section:               # Section name in INI file. This is added if
                             # \`state=present'
                             # automatically when
                             # a single value is
                             # being set. If being
                             # omitted, the
                             # \`option' is placed
                             # before the first
                             # \`section'. Omitting
                             # \`section' is also
                             # required if the
                             # config format does
                             # not support
                             # sections.
      section_has_values:    # Among possibly multiple sections of the same name,
                             # select the first
                             # one that contains
                             # matching options
                             # and values. With
                             # \`state=present', if
                             # a suitable section
                             # is not found, a new
                             # section is added,
                             # including the
                             # required options.
                             # With
                             # \`state=absent', at
                             # most one \`section'
                             # is removed if it
                             # contains the
                             # values.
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
      state:                 # If set to \`absent' and \`exclusive' set to \`true'
                             # all matching
                             # \`option' lines are
                             # removed. If set to
                             # \`absent' and
                             # \`exclusive' set to
                             # \`false' the
                             # specified
                             # \`option=value'
                             # lines are removed,
                             # but the other
                             # \`option's with the
                             # same name are not
                             # touched. If set to
                             # \`present' and
                             # \`exclusive' set to
                             # \`false' the
                             # specified
                             # \`option=values'
                             # lines are added,
                             # but the other
                             # \`option's with the
                             # same name are not
                             # touched. If set to
                             # \`present' and
                             # \`exclusive' set to
                             # \`true' all given
                             # \`option=values'
                             # lines are added and
                             # the other \`option's
                             # with the same name
                             # are removed.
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
      value:                 # The string value to be associated with an
                             # \`option'. May be
                             # omitted when
                             # removing an
                             # \`option'. Mutually
                             # exclusive with
                             # \`values'. \`value=v'
                             # is equivalent to
                             # \`values=[v]'.
      values:                # The string value to be associated with an
                             # \`option'. May be
                             # omitted when
                             # removing an
                             # \`option'. Mutually
                             # exclusive with
                             # \`value'. \`value=v'
                             # is equivalent to
                             # \`values=[v]'.`)]
 ],
 priority:[
  [intro.get('ansible-playbook weights.yml')],
  [intro.get('ansible-playbook override.yml')],
  [intro.get('ansible-playbook override.yml -e weight=50')]
 ],
 secrets:[
  [intro.get('ansible-playbook vault.yml --ask-vault-pass')],
  [step('ansible-playbook vault.yml --ask-vault-pass',`Vault password:

PLAY [blue] ********************************************************************

TASK [Проверить наличие учебного значения] *************************************
[ERROR]: Task failed: Action failed: Assertion failed
Origin: /Users/student/AnsibleLab/examples/intro/vault.yml:6:7

4     - secrets.yml
5   tasks:
6     - name: Проверить наличие учебного значения
        ^ column 7

fatal: [blue]: FAILED! => {"censored": "the output has been hidden due to the fact that 'no_log: true' was specified for this result", "changed": false}

PLAY RECAP *********************************************************************
blue                       : ok=0    changed=0    unreachable=0    failed=1    skipped=0    rescued=0    ignored=0`)],
  [step('ansible-playbook vault.yml --ask-vault-pass',`Vault password:
[ERROR]: Invalid vars_files file '/Users/student/AnsibleLab/examples/intro/secrets.yml': Decryption failed (no vault secrets were found that could decrypt).

Invalid vars_files file '/Users/student/AnsibleLab/examples/intro/secrets.yml'.

<<< caused by >>>

Decryption failed (no vault secrets were found that could decrypt).
Origin: /Users/student/AnsibleLab/examples/intro/secrets.yml`)]
 ],
 environments:[
  [intro.get('ansible-playbook -i inventories/dev site.yml')],
  [step('ansible-playbook -i inventories/demo site.yml',`PLAY [all] *********************************************************************

TASK [Проверить выбор учебной среды] *******************************************
ok: [demo-node] => {
    "changed": false,
    "msg": "All assertions passed"
}

TASK [banner : Подготовить каталог] ********************************************
changed: [demo-node]

TASK [banner : Создать баннер для узла] ****************************************
changed: [demo-node]

PLAY RECAP *********************************************************************
demo-node                  : ok=3    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`)],
  [intro.get('ansible-playbook -i inventories/demo site.yml -e release=v2')]
 ],
 '01':[
  [step('ansible-playbook target.yml',`PLAY [localhost] ***************************************************************

TASK [ansible.builtin.debug] ***************************************************
ok: [localhost] => {
    "msg": "Цель — localhost"
}

PLAY RECAP *********************************************************************
localhost                  : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`)],
  [step('ansible-playbook target.yml',`PLAY [blue] ********************************************************************

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "Цель — blue"
}

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`)],
  [step('ansible-playbook target.yml',`PLAY [blue] ********************************************************************

TASK [ansible.builtin.debug] ***************************************************
ok: [blue] => {
    "msg": "Цель — localhost"
}

PLAY RECAP *********************************************************************
blue                       : ok=1    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0`)]
 ]
}

export function practiceLogs(id,index){
 return tasks[id]?.[index]
}
