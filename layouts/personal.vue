<template>
  <div class="min-h-screen bg-[#f6f8fe]">
    <header class="border-b bg-white">
      <nav
        class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-3 text-sm font-bold text-blue-900"
      >
        <NuxtLink to="/dashboard" class="flex items-center gap-3"
          ><img src="/mascot/logo-teks.svg" class="h-10" alt="MatrIQ" />Beranda</NuxtLink
        >
        <ThemeSelector />
        <div class="flex flex-wrap gap-4">
          <NuxtLink to="/profile">Profil</NuxtLink><NuxtLink to="/showcase">Tampilan</NuxtLink
          ><NuxtLink to="/account">Akun & target</NuxtLink>
        </div>
      </nav>
    </header>
    <main class="mx-auto max-w-5xl pb-16"><slot /></main>
  </div>
</template>
<style scoped>
.router-link-active {
  color: #1d4ed8;
  text-decoration: underline;
  text-underline-offset: 5px;
}
</style>
