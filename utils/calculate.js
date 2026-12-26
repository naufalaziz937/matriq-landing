// A percent is a postfix division by 100. Exponents associate to the right.
export function calculate(text){
 let i=0
 const s=text.trim().replaceAll(',','.').replaceAll('×','*').replaceAll('÷','/')
 function reject(){throw new Error('Periksa angka, tanda operasi, dan kurung.')}
 if(!s||s.length>140)reject()
 function take(c){while(s[i]===' ')i++;if(s[i]===c){i++;return true}return false}
 function value(){
 if(take('-'))return -value()
 if(take('+'))return value()
 if(take('√'))return Math.sqrt(value())
 let n
 if(take('(')){n=sum();if(!take(')'))reject()}
 else{const token=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i)?.[0]
 if(!token)reject()
 i+=token.length;n=Number(token)}
 if(take('%'))n/=100
 return take('^')?n**value():n
 }
 function term(){
 let n=value()
 while(true){if(take('*'))n*=value();else if(take('/')){const d=value();if(!d)reject();n/=d}else return n}
 }
 function sum(){
 let n=term()
 while(true){if(take('+'))n+=term();else if(take('-'))n-=term();else return n}
 }
 const n=sum()
 if(i!==s.length||!Number.isFinite(n))reject()
 return Number(n.toPrecision(13))
}
