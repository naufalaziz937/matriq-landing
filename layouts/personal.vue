<template>
  <div class="min-h-screen bg-[#f6f8fe]">
    <header class="border-b bg-white">
      <nav
        class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-3 text-sm font-bold text-blue-900"
      >
        <NuxtLink to="/dashboard" class="flex items-center gap-3"
          ><img src="/mascot/logo-teks.svg" class="h-10" alt="MatrIQ" /><span class="hidden md:inline">Beranda</span></NuxtLink
        >
        <GlobalSearch compact />
        <ThemeSelector />
        <div class="flex flex-wrap gap-4 personal-links">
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
.personal-links a {padding-block:.55rem}
@media(max-width:720px){.personal-links{width:100%;justify-content:space-between}nav{gap:.5rem;padding:.65rem 1rem}}
@media(max-width:720px){
  nav :deep(.theme-pick){margin-left:auto}
  nav :deep(.theme-pick button){padding-inline:.4rem}
}
@media(max-width:355px){
  nav :deep(.theme-pick button){font-size:0;width:40px;padding:0;justify-content:center;gap:0}
}
</style>
