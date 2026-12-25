import { useAuthStore } from '~/stores/api/auth'

export function useCommunity(endpoint) {
  const auth = useAuthStore(),
    baseURL = useRuntimeConfig().public.apiBase
  const pending = ref(0),
    error = ref(''),
    notice = ref(''),
    busy = computed(() => pending.value > 0)
  async function api(op, data = {}, path = endpoint) {
    pending.value++
    error.value = ''
    try {
      const res = await $fetch(path, {
        baseURL,
        method: 'POST',
        headers: { Authorization: 'Bearer ' + auth.token },
        body: { ...data, op },
        retry: 0,
        timeout: 25000,
      })
      if (res.data?.unavailable) throw new Error('Fitur sosial dinonaktifkan.')
      return res.data
    } catch (e) {
      notice.value = ''
      error.value = e.data?.message || e.message || 'Koneksi terputus. Coba lagi.'
    } finally {
      pending.value--
    }
  }
  async function copy(path) {
    const link = location.origin + path
    try {
      await navigator.clipboard.writeText(link)
      notice.value = 'Tautan disalin.'
    } catch {
      notice.value = link
    }
  }
  return { api, busy, error, notice, copy, role: computed(() => Number(auth.user?.role)) }
}
export const communityDate = (s) =>
  s ? new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Belum ada'
export const communityCategories = [
  'Announcement',
  'Feature Update',
  'Maintenance',
  'Classroom',
  'Assignment',
  'Achievement',
  'Friendship',
  'Competition',
  'Reminder',
  'System',
]
