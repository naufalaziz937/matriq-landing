import assert from 'node:assert/strict'
import { rustDeployment, rustHost } from '../utils/rustDeployment.mjs'
for (const branch of ['dev-rust', 'staging-rust']) {
  assert(rustDeployment('preview', branch))
  assert(!rustDeployment('production', branch))
}
assert(rustDeployment('production', 'main'))
for (const branch of ['dev-express', 'staging-express', 'dev', undefined]) {
  assert(!rustDeployment('preview', branch))
  assert(!rustDeployment('production', branch))
}
for (const host of ['matriqedu.vercel.app', 'matriq-utbk.vercel.app', 'matriq-rust.vercel.app', 'matriq-utbk.id','www.matriq-utbk.id']) assert(rustHost(host))
for (const host of ['matriqedu.vercel.app.invalid','other.invalid','matriq-utbk.id.invalid',undefined]) assert(!rustHost(host))
console.log('PASS Rust production and preview routing')
