import assert from 'node:assert/strict'
import { ROLE_MENUS, activeMenuForPath } from '../utils/roles.js'

for (const [role, menu] of Object.entries(ROLE_MENUS)) {
  for (const {path, name} of menu.filter(item => item.path)) {
    for (const suffix of ['', '/', '/123', '?tab=focus#timer']) {
      assert.equal(activeMenuForPath(path + suffix, role), name)
    }
    assert.equal(activeMenuForPath(path + '-unrelated', role), null)
  }
  assert.equal(activeMenuForPath('/tutor/questions/edit', role), role === '3' ? 'my-questions' : null)
}
console.log('PASS all navigation menus')
