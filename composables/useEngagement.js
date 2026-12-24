import { useAuthStore } from "~/stores/api/auth"
export function useEngagement(endpoint = "engagement") {
  const auth = useAuthStore()
  const baseURL = useRuntimeConfig().public.apiBase
  const data = ref(null), busy = ref(false), message = ref("")
  const scope = ["","admin","user","tutor"][Number(auth.user?.role)]
  async function send(op="summary", params={}) {
    if (busy.value || !scope) return
    busy.value = true
    message.value = ""
    try {
      const res = await $fetch("/"+scope+"/"+endpoint, {
        baseURL,method:"POST",body:{...params,op},retry:0,
        headers:{ Authorization:"Bearer "+auth.token },
      })
      data.value = res.data
      if (op !== "summary") message.value = "Perubahan tersimpan."
      return true
    } catch (e) {
      message.value = e.data?.message || "Koneksi terputus. Coba lagi."
    } finally { busy.value=false }
  }
  onMounted(()=>send())
  return {scope,data,busy,message,send}
}
