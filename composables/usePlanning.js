import { useAuthStore } from "~/stores/api/auth";
export function usePlanning(endpoint = "planning") {
  const auth = useAuthStore(),
    baseURL = useRuntimeConfig().public.apiBase;
  const busy = ref(false),
    error = ref("");
  async function call(op, params = {}, file, filename) {
    if (busy.value) return;
    busy.value = true;
    error.value = "";
    try {
      const download = ["export", "template"].includes(op);
      let body = { ...params, op };
      if (file) {
        body = new FormData();
        body.append("op", op);
        if (endpoint === "reference" && params.kind) body.append("kind", params.kind);
        body.append("file", file);
      }
      const res = await $fetch(
        "/" + ["","admin","user","tutor"][Number(auth.user.role)] + "/" + endpoint,
        {
          baseURL,
          method: "POST",
          headers: { Authorization: "Bearer " + auth.token },
          body,
          retry: 0,
          responseType: download ? "blob" : "json",
        },
      );
      if (download) {
        savePlanningFile(res, filename || "matriq-" + endpoint + "-" + op + ".xlsx");
        return true;
      }
      return res.data;
    } catch (e) {
      const detail = e?.data instanceof Blob ? await e.data.text().then(JSON.parse).catch(() => null) : e?.data;
      error.value = detail?.message || "Data belum dimuat. Coba lagi.";
    } finally {
      busy.value = false;
    }
  }
  return { call, busy, error };
}
export function savePlanningFile(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
