// Manual review step. Run from frontend with its sibling Rust checkout present.
// A deployment never needs network access or a database credential to render PTN pages.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const catalog = await readFile(new URL('../../backend-rust/ops/catalog-2026.sql', import.meta.url), 'utf8')
const approved = new Map(catalog.split('\n').filter(line => line.startsWith('{"legacy"')).map(line => {
  const item = JSON.parse(line.trim().replace(/,$/, ''))
  return [item.nama, item]
}))
assert.equal(approved.size, 251)
async function readAPI(path = '') {
  const res = await fetch('https://matriqedu.vercel.app/api/kampus' + path, {
    redirect: 'error', signal: AbortSignal.timeout(30000)
  })
  assert.equal(res.status, 200)
  const { data } = await res.json()
  assert(Array.isArray(data))
  return data
}
const rows = []
for (const { id, nama, slug, jenis, singkatan, kota, provinsi, provinsi_kode, direktori } of await readAPI()) {
  // Only the manually reviewed non-kedinasan catalog is eligible, never arbitrary admin entries.
  const known = approved.get(nama)
  if (!known) continue
  assert.deepEqual([jenis, singkatan, kota, provinsi_kode], [known.jenis, known.singkatan, known.kota, known.provinsi_kode])
  assert.deepEqual(direktori.jalur, known.direktori.jalur)
  assert.equal(direktori.website, known.direktori.website)
  assert.match(slug, /^[a-z0-9-]+$/)
  assert.match(direktori.verifikasi, /^\d{4}-\d\d-\d\d$/)
  const { jalur, website, verifikasi, ptkn, kode, um } = direktori
  const sumber = known.direktori.sumber
  for (const href of [website, ...sumber].filter(Boolean)) {
    const url = new URL(href)
    assert(['https:', 'http:'].includes(url.protocol) && !url.username && !url.password)
  }
  const prodi = known.legacy ? (await readAPI('/' + id + '/prodi?target=1'))
    .filter(p => /^\d+$/.test(p.target_code)).map(p => p.nama) : []
  rows.push({ slug:slug.replace(/-\d+$/, ''), nama, singkatan, jenis, kota, provinsi, ptkn, kode,
    jalur, website, verifikasi, sumber, prodi, um:um ? [] : undefined })
  if (um) {
    for (const line of catalog.split('\n').filter(line => line.includes('"kodePtkin":'))) {
      const item = JSON.parse(line.trim().replace(/,$/, ''))
      if (item.kodePtkin === um) rows.at(-1).um.push(item.nama)
    }
    assert(rows.at(-1).um.length)
  }
}
assert.equal(new Set(rows.map(row => row.slug)).size, approved.size)
assert.equal(rows.length, approved.size)
assert.equal(rows.flatMap(row => row.um || []).length, 1398)
assert.equal(rows.flatMap(row => row.prodi).length, 607)
await writeFile(new URL('campuses.json', import.meta.url), '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]\n')
