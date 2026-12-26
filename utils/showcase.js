export const profileLabels = {
  name: 'Nama tampilan',
  photo: 'Foto',
  cover: 'Sampul',
  bio: 'Bio',
  campus: 'PTN impian',
  program: 'Program studi',
  target: 'Target UTBK',
  streak: 'Hari beruntun',
  xp: 'Total XP',
  level: 'Level',
  badges: 'Lencana',
  achievements: 'Pencapaian',
  practice: 'Latihan',
  quiz: 'Quiz Kilat selesai',
  activity: 'Aktivitas belajar',
  matches: 'Pertandingan',
  friends: 'Teman',
}
export function profileConfig(data) {
  const keys = Object.keys(profileLabels)
  return {
    order: ['name','photo','cover','bio','friends','streak','level','campus','program','badges','achievements','xp','target','quiz','practice','matches','activity'],
    badges: [],
    achievements: [],
    name: '',
    cover: '',
    bio: '',
    ...data.config,
    visibility:{...Object.fromEntries(keys.map(k=>[k,'private'])),...data.config?.visibility,name:'public',photo:'public',bio:'public'},
  }
}
