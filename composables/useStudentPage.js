import { useAuthStore } from '~/stores/api/auth';
import { canAccessPage } from '~/utils/roles';

export function useStudentPage(permission) {
  const auth = useAuthStore();
  const ready = ref(false);
  async function authorize() {
    auth.initializeAuth();
    if (!auth.token) {
      await navigateTo('/login');
      return false;
    }
    const user = auth.user || await auth.fetchCurrentUser();
    if (Number(user?.role) !== 2 || !user.is_activate || !canAccessPage(user.role, permission)) {
      await navigateTo('/dashboard');
      return false;
    }
    ready.value = true;
    return true;
  }
  return { ready, authorize };
}
