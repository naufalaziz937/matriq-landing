<script setup>
import { useAuthStore } from '~/stores/api/auth'
import { useSupportSettingsStore } from '~/stores/api/supportSettings'
const props = defineProps({ login:Boolean, email:String, password:String })
const settings = useSupportSettingsStore()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const busy = ref(false)
const error = ref('')
const baseURL = useRuntimeConfig().public.apiBase
function request(action,body) {
  return $fetch('/auth/google/'+action,{
    baseURL, method:'POST', credentials:'include', retry:0, timeout:25000,
    headers:{'X-Matriq-CSRF':'1'}, body
  })
}
async function start(link) {
  if (busy.value) return
  error.value = ''
  if (link && (!props.email?.trim() || !props.password)) {
    error.value = 'Isi email dan kata sandi akun MatrIQ terlebih dahulu.'
    return
  }
  busy.value = true
  try {
    const body = link ? {link,email:props.email,password:props.password} : {}
    const {data} = await request('start',body)
    const target = new URL(data.url)
    if (target.origin !== 'https://accounts.google.com') throw new Error()
    location.assign(target.href)
  } catch {
    error.value = link ? 'Periksa email dan kata sandi MatrIQ.' : 'Google tidak dapat dihubungi.'
    busy.value = false
  }
}
onMounted(async()=>{
  if (!props.login || !('state' in route.query || 'code' in route.query || 'error' in route.query)) return
  const {code,state,error:denied} = route.query
  busy.value = true
  try {
    await router.replace('/login')
    if (denied || typeof code !== 'string' || typeof state !== 'string') {
      error.value = 'Login Google dibatalkan atau tidak lengkap.'
      return
    }
    const {data} = await request('callback',{code,state})
    auth.saveAuth(data)
    localStorage.setItem('justLoggedIn','1')
    await navigateTo('/dashboard',{replace:true})
  } catch (e) {
    error.value = e.data?.message || 'Login Google tidak berhasil. Silakan coba lagi.'
  } finally { busy.value = false }
})
</script>
<template>
  <section v-if="settings.data.google_enabled || busy || error" class="mt-3 grid gap-2 text-center text-sm">
    <template v-if="settings.data.google_enabled">
      <button type="button" class="rounded-xl border border-blue-200 bg-white p-3 font-bold text-blue-800" :disabled="busy" @click="start(false)">Lanjutkan dengan Google</button>
      <button v-if="login" type="button" class="font-semibold text-blue-700" :disabled="busy" @click="start(true)">Tautkan Google ke akun MatrIQ</button>
    </template>
    <div v-if="busy" class="h-2 animate-pulse rounded-full bg-blue-200"></div>
    <p v-if="error" role="alert" class="text-rose-700">{{ error }}</p>
  </section>
</template>
