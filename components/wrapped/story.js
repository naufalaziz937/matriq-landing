export const worlds = {
 PU:['#281359','#bb98ff','The Logic Master',['P → Q','P ∧ Q','¬Q → ¬P','∴ Q','P ↔ Q']],
 PPU:['#002b89','#52f4d8','The Word Explorer',['konkret','abstrak','implisit','eksplisit','makna']],
 PBM:['#592019','#ffab40','The Language Architect',['Namun,','risiko','praktik','izin','aktivitas']],
 PK:['#102b27','#adff42','The Calculator',['x² + 2x + 1','√x','π','Σ','¾','f(x)','25%','log x']],
 LIP:['#661632','#ffac95','The Story Seeker',['gagasan','fakta','bukti','simpulan','konteks']],
 LBE:['#581353','#ff9ade','The Global Reader',['Although','Evidence','Moreover','Inference','Perspective']],
 PM:['#002955','#4de8ff','The Strategist',['△ ABC','x, y','r²','y = 2x','90°']]
}
export const fmt=n=>Number(n).toLocaleString('id-ID',{maximumFractionDigits:1})
export const percent=(a,b)=>b?fmt(a*100/b)+'%':'—'
export const date=(stamp,zone='Asia/Jakarta')=>new Date(stamp).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:zone})
export function subjects(rows=[]){
 const map=new Map()
 for(const r of rows||[]){
   const k=r.subject==='LBI'?'LIP':r.subject
   if(!Object.hasOwn(worlds,k)||!(r.n>0))continue
   const prev=map.get(k)||{subject:k,n:0,hits:0}
   prev.n+=r.n
   prev.hits=r.hits==null||prev.hits==null?null:prev.hits+r.hits
   map.set(k,prev)
 }
 return [...map.values()].sort((a,b)=>b.n-a.n||a.subject.localeCompare(b.subject))
}
export function persona(d,rows){
 if(!(d.answered>=5)||!rows.length)return
 if(d.streak>=5)return ['The Regular',d.streak+' hari berturut-turut, kamu menyelesaikan soal setiap hari.','PU']
 if(d.repaired>=3)return ['The Comeback Kid',d.repaired+' soal yang sempat salah akhirnya kamu jawab tepat.','PBM']
 if(rows.length>=5&&rows[0].n*2<=d.answered)return ['The Explorer','Kamu menjajal '+rows.length+' subtes. Tak satu pun mengambil lebih dari separuh jawabanmu.','LBE']
 if(d.rhythm?.period==='Malam')return ['The Night Owl',d.rhythm.n+' sesi selesai pada malam hari, lebih sering daripada waktu lainnya.','PM']
 if(rows[0].n===rows[1]?.n)return ['The Collector','Ada '+rows.filter(x=>x.n===rows[0].n).length+' subtes yang sama seringnya kamu kerjakan.','PPU']
 const {subject,n}=rows[0]
 return [worlds[subject][2],fmt(n)+' dari '+fmt(d.answered)+' jawabanmu berasal dari '+subject+'.',subject]
}
export function scenes(d,config){
 const rows=subjects(d.subjects), top=rows[0], best=rows.find(x=>x.subject===d.strong)
 const identity=persona(d,rows), g=d.growth, t=d.tough
 const list=[]
 function add(key,label,value,body,style='count',theme='PM',unit=''){
   if(value==null||value==='')return
   list.push({key,label,value,body,style,theme,unit})
 }
 for(const key of config.scenes){
  switch(key){
   case 'days': if(d.days)add(key,'Hari belajar',d.days,d.first?'Catatan pertamamu di periode ini jatuh pada '+date(d.first+'T00:00:00Z',d.zone)+'.':'Hari dengan aktivitas belajar yang tercatat.','path','PPU','hari');break
   case 'answered': if(d.answered)add(key,'Jawaban tercatat',d.answered,d.runs?'Dari '+fmt(d.runs)+' sesi tuntas. Soal yang kamu ulang di sesi lain ikut dihitung.':'Soal yang kamu ulang di sesi lain ikut dihitung.','count','PK','soal');break
   case 'hits': if(d.answered)add(key,'Jawaban benar',d.hits,fmt(d.wrong)+' jawaban masih bisa kamu tinjau kembali.','ring','PPU');break
   case 'accuracy': if(d.answered)add(key,'Akurasi',percent(d.hits,d.answered),fmt(d.hits)+' tepat dari '+fmt(d.answered)+' jawaban yang dinilai.','ring','PM');break
   case 'minutes': if(d.minutes)add(key,'Waktu untuk fokus',d.minutes<60?d.minutes:Math.floor(d.minutes/60)+' jam '+d.minutes%60+' menit','Dari '+fmt(d.sessions)+' sesi Matriq Focus yang kamu tuntaskan. Jeda tidak dihitung.','clock','PBM',d.minutes<60?'menit':'');break
   case 'sessions': if(d.sessions)add(key,'Sesi fokus',d.sessions,'Kamu bertahan sampai timer berbunyi.','clock','PBM');break
   case 'rhythm': if(d.rhythm)add(key,'Ritme belajarmu',d.rhythm.period,fmt(d.rhythm.n)+' sesi soal selesai pada waktu ini. Ini waktu selesai yang paling sering muncul di zona '+d.zone+'.','sky',d.rhythm.period==='Malam'?'PU':'PBM');break
   case 'streak': if(d.streak)add(key,'Rentetan terpanjang',d.streak,d.streak===1?'Sehari dengan jawaban tercatat. Besok bisa jadi hari kedua.':'Sepanjang rentetan ini, setiap hari ada jawaban yang kamu kirim.','path','PBM','hari');break
   case 'top': if(top){
     add('guess','Coba tebak','Subtes mana yang paling sering kamu kerjakan?','Pilih satu kartu. Tebakanmu tidak mengubah hasil.','guess','PU')
     add('hold','Rahasia di balik kartu','Tahan untuk membuka','Atau ketuk tombol buka.','hold','PU')
     add('reveal','Paling sering kamu kerjakan',top.subject,fmt(top.n)+' jawaban · '+percent(top.n,d.answered)+' dari seluruh jawabanmu.','reveal',top.subject)
     add('ranking','Urutan subtes','Paling sering kamu kerjakan','Dihitung dari jumlah jawaban. Jika sama, kode diurutkan menurut abjad.','ranking',top.subject)
   }break
   case 'strong': if(best?.n>=5&&best.hits!=null)add(key,'Akurasi tertinggi',best.subject,fmt(best.hits)+' dari '+fmt(best.n)+' tepat ('+percent(best.hits,best.n)+'). Hanya subtes dengan minimal lima jawaban.','ring',best.subject);break
   case 'growth': if(g&&Object.hasOwn(worlds,g.subject))add(key,'Kenaikan terbesar · '+g.subject,'+'+fmt(g.after_pct-g.before_pct),fmt(g.before_pct)+'% menjadi '+fmt(g.after_pct)+'%. Dua paruh periode dengan '+g.n1+' dan '+g.n2+' jawaban.','growth',g.subject,'poin persentase');break
   case 'trend': if(d.trend!=null)add(key,'Perubahan akurasi',(d.trend>0?'+':'')+fmt(d.trend),'Paruh kedua dibanding paruh pertama. Minimal lima jawaban per paruh.','path','PM','poin persentase');break
   case 'tough': if(t?.topic&&Object.hasOwn(worlds,t.subject))add(key,'Coba lagi di '+t.subject,t.topic,fmt(t.wrong)+' dari '+fmt(t.n)+' jawaban belum tepat. Akurasi terendah di antara topik dengan minimal lima jawaban dan dua kesalahan.','tough',t.subject);break
   case 'personality': if(identity)add(key,'Gaya belajar periode ini',identity[0],identity[1],'identity',identity[2]);break
   case 'games': if(d.games)add(key,'Main bersama',d.games,d.wins+' kali di posisi pertama, '+d.podiums+' kali di tiga besar dengan jawaban benar. '+d.perfect+' pertandingan sempurna.','arcade','PU','laga');break
   case 'quiz': if(d.quiz)add(key,'Quiz Kilat',d.quiz,'Sesi yang kamu selesaikan di luar mode Endless.','arcade','LBE','sesi');break
   case 'delta': if(d.delta!=null)add(key,'Selisih skor tryout',(d.delta>0?'+':'')+fmt(d.delta),'Skor terakhir dikurangi skor pertama di Rekap Tryout.','path','PM');break
   default:{
     const detail={score:['Skor tertinggi','Dari Rekap Tryout milikmu.'],repaired:['Akhirnya tepat','Soal yang sempat salah lalu berhasil kamu jawab.'],xp:['XP terkumpul','Dari aktivitas di periode ini.'],badges:['Lencana baru','Lencana yang berhasil kamu buka.'],challenge:['Tantangan tuntas','Target harian dan mingguan yang kamu capai.'],campus:['Tujuanmu','Pilihan kampus pertamamu saat ini.']}[key]
     if(detail&&(d[key]||key==='score'&&d.score!=null))add(key,detail[0],d[key],detail[1],'arcade','LIP')
   }
  }
 }
 return list
}
