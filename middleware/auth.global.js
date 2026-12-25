import { useAuthStore } from "~/stores/api/auth";

const publicRoutes = new Set(["/login", "/register", "/about"]);
const authRoutes = new Set(["/login", "/register"]);

export default defineNuxtRouteMiddleware(async (to) => {
  // Sesi disimpan di localStorage, jadi restore dilakukan setelah masuk client.
  if (import.meta.server) return;

  const authStore = useAuthStore();
  if (authStore.loggingOut) {
    if (to.path !== "/login") return abortNavigation();
    return;
  }
  authStore.beginNavigation();
  const authenticated = await authStore.restoreAuth();

  if (authStore.restoreFailed) return;

  if (to.path === "/") {
    return navigateTo(authenticated ? "/dashboard" : "/login", {
      replace: true,
    });
  }

  if (authRoutes.has(to.path) && authenticated) {
    return navigateTo("/dashboard", { replace: true });
  }

  if (!publicRoutes.has(to.path) && !authenticated) {
    if (to.path === "/classroom" && /^[a-f0-9]{16}$/i.test(String(to.query.join))) {
      return navigateTo({path:"/login",query:{join:to.query.join}},{replace:true})
    }
    if (to.path === "/profile" && to.query.u && /^@?[a-z][a-z0-9._]{2,23}$/i.test(String(to.query.u))) {
      return navigateTo({path:"/login",query:{u:to.query.u}},{replace:true})
    }
    if (to.path === "/play" && /^[a-f0-9]{10}$/i.test(String(to.query.room))) {
      return navigateTo({path:"/login",query:{room:to.query.room}},{replace:true})
    }
    return navigateTo("/login", { replace: true });
  }
});
