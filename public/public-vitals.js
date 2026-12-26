if (location.hostname === 'matriqedu.vercel.app' && navigator.doNotTrack !== '1') {
  const send = headers => fetch('/metrics', {method:'POST',headers,keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{})
  send({'X-Matriq-Stage':'landing'})
  import('/matriq-vitals.js').then(({onLCP,onINP,onCLS})=>{
    const report = ({name,value})=>send({'X-Web-Vital':name+'='+(name==='CLS'?value.toFixed(4):Math.round(value))})
    onLCP(report)
    onINP(report)
    onCLS(report)
  }).catch(()=>{})
}
