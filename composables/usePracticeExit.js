export function usePracticeExit(active, save) {
  const { $appDialog } = useNuxtApp()
  onBeforeRouteLeave(async () => {
    if (!active()) return true
    const leave = await $appDialog.confirm({
      title: 'Keluar dari latihan?',
      message: 'Waktu latihan tetap berjalan jika ada batas waktu. Kamu bisa melanjutkan dari halaman Latihan.',
      confirmText: 'Keluar',
      cancelText: 'Tetap di sini',
    })
    if (leave) await save?.()
    return leave
  })
}
