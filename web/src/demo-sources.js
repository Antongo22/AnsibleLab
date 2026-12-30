// Bundle only the public teaching fixtures. Do not look up paths submitted
// in the editor or load the student's inventory, secrets or solutions.
import screen from '../../examples/intro/screen.yml'
import hello from '../../examples/intro/hello.yml'
import config from '../../examples/intro/ansible.cfg'
import inventory from '../../examples/intro/inventory.yml'
import web from '../../examples/intro/group_vars/web.yml'
import green from '../../examples/intro/host_vars/green.yml'
import label from '../../examples/intro/label.yml'
import requirements from '../../examples/intro/requirements.yml'
import ini from '../../examples/intro/ini.yml'
import weights from '../../examples/intro/weights.yml'
import override from '../../examples/intro/override.yml'
import vault from '../../examples/intro/vault.yml'
import site from '../../examples/intro/site.yml'
import dev from '../../examples/intro/inventories/dev/hosts.yml'
import demo from '../../examples/intro/inventories/demo/hosts.yml'
import defaults from '../../examples/intro/roles/banner/defaults/main.yml'
import tasks from '../../examples/intro/roles/banner/tasks/main.yml'
import template from '../../examples/intro/roles/banner/templates/banner.j2'

const hosts={'inventory.yml':inventory,'group_vars/web.yml':web,'host_vars/green.yml':green}
export const demoSources={
 project:{'ansible.cfg':config,'screen.yml':screen},
 yaml:{'hello.yml':hello,'inventory.yml':inventory},
 config:{'ansible.cfg':config},
 inventory:{'hello.yml':hello,...hosts},
 adhoc:hosts,
 '01':{'screen.yml':screen},
 check:{'label.yml':label,'inventory.yml':inventory},
 galaxy:{'requirements.yml':requirements,'ini.yml':ini,'ansible.cfg':config},
 priority:{'weights.yml':weights,'override.yml':override,...hosts},
 secrets:{'vault.yml':vault},
 environments:{'site.yml':site,'inventories/dev/hosts.yml':dev,'inventories/demo/hosts.yml':demo,
  'roles/banner/defaults/main.yml':defaults,'roles/banner/tasks/main.yml':tasks,'roles/banner/templates/banner.j2':template}
}
