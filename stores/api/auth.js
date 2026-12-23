import { defineStore } from "pinia";
export const useAuthStore = defineStore("auth", () => {
  /** @type {import('vue').Ref<import('../../types/api').Account | null>} */
  const user = ref(null);
  const token = ref(null);

  const isLoading = ref(false);
  const loggingOut = ref(false);
  const logoutWarning = ref("");
  const error = ref("");
  const isAuthInitialized = ref(false);

  const isActivated = computed(() => user.value?.is_activate === true);
  const isAuthenticated = computed(() => Boolean(token.value && user.value));
  let restorePromise = null;

  // ======================================================
  // HELPERS
  // ======================================================

  function getApiBase() {
    const config = useRuntimeConfig();
    return config.public.apiBase;
  }

  function getSavedToken() {
    if (token.value) {
      return token.value;
    }

    if (!import.meta.client) {
      return null;
    }

    const savedToken =
      localStorage.getItem("token");

    if (savedToken) {
      token.value = savedToken;
    }

    return savedToken;
  }

  function saveAuth(data) {
    if (loggingOut.value) return;
    checkedToken = null;
    restoreFailed.value = false;
    token.value = data?.token || null;
    user.value = data?.user || null;
    isAuthInitialized.value = true;

    if (!import.meta.client) {
      return;
    }

    if (token.value) {
      localStorage.setItem(
        "token",
        token.value,
      );
    }

    if (user.value) {
      localStorage.setItem(
        "user",
        JSON.stringify(user.value),
      );
    }
  }

  // ======================================================
  // REGISTER
  // ======================================================

  async function register(payload) {
    isLoading.value = true;
    error.value = "";

    try {
      const response = await $fetch(
        "/auth/register",
        {
          baseURL: getApiBase(),
          method: "POST",
          body: payload,
        },
      );

      return {
        success: true,
        data: response?.data,
      };
    } catch (err) {

      error.value =
        err?.data?.message ||
        err?.message ||
        "Terjadi kesalahan saat membuat akun";

      return {
        success: false,
        message: error.value,
      };
    } finally {
      isLoading.value = false;
    }
  }

  // ======================================================
  // LOGIN
  // ======================================================

  async function login(email, password) {
    isLoading.value = true;
    error.value = "";

    try {
      const response = await $fetch(
        "/auth/login",
        {
          credentials: "include",
          baseURL: getApiBase(),
          method: "POST",
          body: {
            email,
            password,
          },
        },
      );

      saveAuth(response?.data);

      return {
        success: true,
        data: response?.data,
      };
    } catch (err) {

      error.value =
        err?.data?.message ||
        err?.message ||
        "Email atau password salah";

      return {
        success: false,
        message: error.value,
      };
    } finally {
      isLoading.value = false;
    }
  }

  // ======================================================
  // CURRENT USER
  // ======================================================

  let pendingUser = null;
  // Only reuse a successful check within this navigation and session.
  let checkedToken = null;
  const restoreFailed = ref(false);
  function beginNavigation() {
    checkedToken = null;
  }
  function fetchCurrentUser() {
    if (loggingOut.value) return Promise.resolve(user.value);
    const savedToken = getSavedToken();
    if (!savedToken) return Promise.resolve(null);
    if (checkedToken === savedToken && user.value) return Promise.resolve(user.value);
    if (pendingUser?.token === savedToken) return pendingUser.request;

    const request = loadUser(savedToken).finally(() => {
      if (pendingUser?.request === request) pendingUser = null;
    });
    pendingUser = { token: savedToken, request };
    return request;
  }

  async function loadUser(savedToken) {
    try {
      const response = await $fetch(
        "/auth/me",
        {
          timeout: 12000, retry: 0,
          baseURL: getApiBase(),
          headers: {
            Authorization:
              `Bearer ${savedToken}`,
          },
        },
      );

      if (savedToken !== getSavedToken()) return user.value;
      checkedToken = response?.data ? savedToken : null;
      user.value =
        response?.data || null;

      if (
        import.meta.client &&
        user.value
      ) {
        localStorage.setItem(
          "user",
          JSON.stringify(user.value),
        );
      }

      return user.value;
    } catch (err) {
      if (savedToken !== getSavedToken()) return user.value;

      if (err?.status === 401 || err?.statusCode === 401) {
        clearSession();
      }

      return null;
    }
  }

  // ======================================================
  // ONBOARDING
  // ======================================================

  async function completeOnboarding(payload) {
    isLoading.value = true;
    error.value = "";

    try {
      const savedToken =
        getSavedToken();

      if (!savedToken) {
        throw new Error(
          "Token login tidak ditemukan",
        );
      }

      const response = await $fetch(
        "/onboarding",
        {
          baseURL: getApiBase(),
          method: "POST",
          headers: {
            Authorization:
              `Bearer ${savedToken}`,
          },
          body: payload,
        },
      );

      user.value =
        response?.data || null;

      if (
        import.meta.client &&
        user.value
      ) {
        localStorage.setItem(
          "user",
          JSON.stringify(user.value),
        );
      }

      return {
        success: true,
        data: response?.data,
      };
    } catch (err) {

      error.value =
        err?.data?.message ||
        err?.message ||
        "Gagal menyimpan profil";

      return {
        success: false,
        message: error.value,
      };
    } finally {
      isLoading.value = false;
    }
  }

  // ======================================================
  // RESET PASSWORD
  // ======================================================

  async function resetPassword(
    password_lama,
    password_baru,
    konfirmasi_password,
  ) {
    isLoading.value = true;
    error.value = "";

    try {
      const savedToken =
        getSavedToken();

      if (!savedToken) {
        throw new Error(
          "Token login tidak ditemukan",
        );
      }

      const response = await $fetch(
        "/auth/reset-password",
        {
          baseURL: getApiBase(),
          method: "PUT",
          headers: {
            Authorization:
              `Bearer ${savedToken}`,
          },
          body: {
            password_lama,
            password_baru,
            konfirmasi_password,
          },
        },
      );

      return {
        success: true,
        data: response,
      };
    } catch (err) {

      error.value =
        err?.data?.message ||
        err?.message ||
        "Gagal mengubah password";

      return {
        success: false,
        message: error.value,
      };
    } finally {
      isLoading.value = false;
    }
  }

  // ======================================================
  // INITIALIZE AUTH
  // ======================================================

  function initializeAuth() {
    if (!import.meta.client || isAuthInitialized.value) {
      return;
    }
    user.value = null;

    const savedToken =
      localStorage.getItem("token");

    const savedUser =
      localStorage.getItem("user");

    token.value =
      savedToken || null;

    if (savedUser) {
      try {
        user.value =
          JSON.parse(savedUser);
      } catch {
        user.value = null;

        localStorage.removeItem(
          "user",
        );
      }
    }
  }

  async function restoreAuth() {
    if (loggingOut.value) return false;
    if (!import.meta.client) return false;
    if (isAuthInitialized.value) return isAuthenticated.value;
    if (restorePromise) return restorePromise;

    restorePromise = (async () => {
      initializeAuth();

      if (!token.value) {
        user.value = null;
        isAuthInitialized.value = true;
        return false;
      }

      const currentUser = await fetchCurrentUser();
      if (!currentUser) {
        restoreFailed.value = Boolean(token.value);
        return false;
      }

      isAuthInitialized.value = true;
      return isAuthenticated.value;
    })().finally(() => {
      restorePromise = null;
    });

    return restorePromise;
  }

  // ======================================================
  // LOGOUT
  // ======================================================

  async function logout() {
    if (loggingOut.value) return;
    const router = useRouter();
    const baseURL = getApiBase();
    loggingOut.value = true;
    logoutWarning.value = "";
    const identity = user.value?.user_id;
    const revoke = () => $fetch('/auth/logout', {
      baseURL, credentials: 'include', method: 'POST', retry: 0, timeout: 6000,
      headers: { 'X-Matriq-CSRF': '1' },
    });
    try {
      if (navigator.locks) await navigator.locks.request('matriq-session', revoke);
      else await revoke();
    } catch {
      logoutWarning.value = 'Kamu sudah keluar di perangkat ini. Server belum mengonfirmasi penutupan sesi. Masuk kembali dan ulangi logout saat koneksi stabil.';
    }
    // Keep the mounted profile intact until the login page takes over.
    localStorage.removeItem("user");
    localStorage.removeItem("justLoggedIn");
    localStorage.removeItem("kilat:" + identity);
    localStorage.removeItem("token");
    try {
      await router.replace("/login");
    } finally {
      if (router.currentRoute.value.path !== "/login") window.location.replace("/login");
    }
  }

  function finishLogout() {
    if (!loggingOut.value) return;
    clearSession();
    isLoading.value = false;
    loggingOut.value = false;
  }

  function clearSession() {
    checkedToken = null;
    restoreFailed.value = false;
    user.value = null;
    token.value = null;
    error.value = "";
    isAuthInitialized.value = true;

    if (!import.meta.client) {
      return;
    }

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem(
      "justLoggedIn",
    );
  }

  return {
    user,
    token,
    loggingOut,
    logoutWarning,
    finishLogout,
    isLoading,
    error,
    isAuthInitialized,
    isAuthenticated,
    isActivated,

    register,
    login,
    fetchCurrentUser,
    completeOnboarding,
    resetPassword,

    initializeAuth,
    restoreAuth,
    beginNavigation,
    restoreFailed,
    logout,
    clearSession,
    saveAuth,
  };
});
