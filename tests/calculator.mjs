import assert from 'node:assert/strict'
import {calculate} from '../utils/calculate.js'
for(const [x,n] of [['(1/2+0,25)×4',3],['15%×200',30],['2^3^2',512],['-2^2',-4],['√(9+7)',4],['2÷0.5',4]])assert.equal(calculate(x),n)
for(const x of ['1/0','√(-1)','1 2','()','sin(9)','1+','2**5'])assert.throws(()=>calculate(x))
