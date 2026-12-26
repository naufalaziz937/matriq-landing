import assert from 'node:assert/strict'
import { campusResults } from '../utils/campusCatalog.js'
const data=[
 {nama:'Universitas Andalas Barat',singkatan:'UAB'},
 {nama:'Universitas Andalas',singkatan:'UNAND',provinsi:'Sumatera Barat',provinsi_kode:'13',kota:'Padang',jenis:'Universitas',direktori:{jalur:['SNBP 2026']}},
 {nama:'Universitas Islam Negeri Sunan Kudus',singkatan:'UIN Kudus',direktori:{ptkn:true,alias:['IAIN Kudus']}}
]
for(const query of ['unand','UNAND','unadn','Padang','Sumatera','universitas andalas'])assert.equal(campusResults(data,query)[0],data[1])
assert.deepEqual(campusResults(data,'IAIN','PTKN'),[data[2]])
assert.deepEqual(campusResults(data,'','Universitas','13','SNBP 2026'),[data[1]])
assert.deepEqual(campusResults(data,'','PTKN','','SNBP 2026'),[])
console.log('Campus search OK')
