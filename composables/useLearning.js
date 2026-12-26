import { useAuthStore } from "~/stores/api/auth";
export const learningModes = {
  diagnostic: "Tes diagnostik",
  adaptive: "Latihan Adaptif",
  mistakes: "Ulangi Kesalahan",
  review: "Review Terjadwal",
};
export const learningSources = {
  practice: "Latihan Soal",
  quiz: "Quiz Kilat",
  exam: "Tryout",
  ...learningModes,
};
export function useLearning() {
  const auth = useAuthStore(),
    baseURL = useRuntimeConfig().public.apiBase;
  const busy = ref(false),
    error = ref("");
  async function ask(op, params = {}) {
    if (busy.value || auth.loggingOut) return;
    busy.value = true;
    error.value = "";
    const prefix = { 1: "admin", 2: "user/practice", 3: "tutor" }[
      auth.user?.role
    ];
    try {
      const res = await $fetch("/" + prefix + "/learning", {
        baseURL,
        method: "POST",
        headers: { Authorization: "Bearer " + auth.token },
        body: { ...params, op },
        retry: 0,
      });
      return res.data;
    } catch (e) {
      error.value =
        e?.data?.message || "Belum tersimpan. Periksa koneksi dan coba lagi.";
    } finally {
      busy.value = false;
    }
  }
  return { busy, error, ask };
}
