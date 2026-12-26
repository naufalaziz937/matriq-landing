// SNPMB 2027, Informasi SNPMB p. 23. Practice session limits are independent.
export const selectionYear = 2027
export const examMinutes = 195
export const examSource = 'https://files.snpmb.id/web2027/Informasi%20SNPMB%202027.pdf#page=23'
export const subjectNames: Record<string,string> = {
  PU: 'Penalaran Umum', PPU: 'Pengetahuan dan Pemahaman Umum',
  PBM: 'Pemahaman Bacaan dan Menulis', PK: 'Pengetahuan Kuantitatif',
  LIP: 'Literasi Ilmu Pengetahuan', LBE: 'Literasi Bahasa Inggris', PM: 'Penalaran Matematika'
}
export const subjectCodes = Object.keys(subjectNames)
export const subjectOptions = subjectCodes.map(code=>({code,label:subjectNames[code]}))
export const officialCount: Record<string,number> = {PU:30,PPU:20,PBM:20,PK:20,LIP:30,LBE:20,PM:20}
export const examCount = Object.values(officialCount).reduce((a,b)=>a+b,0)
export const activeCode = (code:string) => code.toUpperCase()==='LBI'?'LIP':code.toUpperCase()
export const scoreKeys = subjectCodes.map(code=>code==='LIP'?'lbi':code.toLowerCase())
export const scoreLabel = (key:string,date?:string) => key==='lbi' && date && date.slice(0,4)<'2027'?'LBI':activeCode(key)
export const lipReading = 'Cari ide pokok dan informasi tersurat atau tersirat. Tafsirkan bukti, uji argumen, lalu tarik kesimpulan dari bacaan tentang sains, teknologi, masyarakat, budaya, lingkungan, ekonomi, kesehatan, atau pendidikan.'
