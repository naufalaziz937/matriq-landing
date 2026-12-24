export const lipGroups = [
  { code: 'SAINTEK', name: 'Saintek', description: 'Sains dan Teknologi' },
  { code: 'SOSHUM', name: 'Soshum', description: 'Sosial dan Humaniora' },
]
export const lipGroup = (name = '') => lipGroups.find(g => name.startsWith(g.code + ' · '))?.code ?? 'UNCLASSIFIED'
export const lipTopic = (name = '') => name.replace(/^(SAINTEK|SOSHUM) · /, '')
export function materialLabel(code: string, name: string) {
  return code === 'LIP' && lipGroup(name) === 'UNCLASSIFIED' ? 'Belum Dikategorikan · ' + name : name
}
