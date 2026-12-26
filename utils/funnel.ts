export const stages = ['login','register','registered','onboarded','dashboard','quiz','practice','started','result'] as const
export type Stage = typeof stages[number]
