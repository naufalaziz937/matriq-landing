import assert from 'node:assert/strict'
import {subjects,scenes,percent,persona} from '../components/wrapped/story.js'
const cfg={scenes:['days','answered','top','accuracy','personality','strong','growth','games','rhythm']}
assert.deepEqual(scenes({answered:0},cfg),[])
const d={answered:1,hits:0,runs:1,subjects:[{subject:'LBI',n:1,hits:0}],strong:'LIP'}
assert.deepEqual(scenes(d,cfg).map(s=>s.key),['answered','guess','hold','reveal','ranking','accuracy'])
assert.equal(scenes(d,cfg).at(-1).value,'0%')
assert.equal(percent(3,3),'100%')
assert.equal(percent(0,0),'—')
const rows=subjects([...d.subjects,{subject:'LIP',n:4,hits:4},{subject:'PM',n:5,hits:5}])
assert.deepEqual(rows,[{subject:'LIP',n:5,hits:4},{subject:'PM',n:5,hits:5}])
assert.equal(persona({answered:10},rows)[0],'The Collector')
assert.equal(persona({answered:10,streak:5},rows)[0],'The Regular')
assert.equal(scenes({...d,subjects:rows,answered:10,hits:9,strong:'PM'},cfg).find(s=>s.key==='strong').value,'PM')
assert.deepEqual(scenes(d,{scenes:['quiz','growth','personality']}),[])
console.log('PASS story eligibility, legacy alias, ties, performance and persona')
