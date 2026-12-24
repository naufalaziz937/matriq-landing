import { subjectCodes } from '~/utils/curriculum'

// Only persist the subject in the URL. Never put search text in browser history.
export function useQuestionScope(filters, reload) {
  const route = useRoute()
  const router = useRouter()
  function restore() {
    const code = subjectCodes.includes(route.query.subtest) ? route.query.subtest : ''
    if (filters.subtest === code) return false
    Object.assign(filters, { subtest: code, lip_group: '', category: '' })
    return true
  }
  watch(() => route.query.subtest, () => {
    if (restore()) reload()
  })
  function apply() {
    if ((route.query.subtest || '') !== filters.subtest) {
      router.replace({ query: { ...route.query, subtest: filters.subtest || undefined } })
    }
    reload()
  }
  return { restore, apply }
}
