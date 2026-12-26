export function describeAnswer(q,value){
 if(!value)return 'Belum dijawab'
 if(q.question_type==='matrix')return q.options.map((o,i)=>o.text+' → '+(q.options[0].labels[value.charCodeAt(i)-65]||'—')).join('\n')
 if(q.question_type==='multi')return q.options.filter(o=>value.includes(o.key)).map(o=>o.key+'. '+o.text).join('\n')
 return value
}
