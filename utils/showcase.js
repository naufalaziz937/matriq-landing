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
    order: keys,
    visibility: Object.fromEntries(keys.map((k) => [k, 'private'])),
    badges: [],
    achievements: [],
    name: '',
    cover: '',
    bio: '',
    ...data.config,
  }
}
