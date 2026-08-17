import { acceptHMRUpdate, defineStore } from "pinia";
import type { User } from "oidc-client-ts";
import { computed } from "vue";
import { Permission, Users, type RoleResponse } from "~/api/generate";

export const useAuth = defineStore("auth", () => {
  const authUser = ref<User | null>(null);
  // Rôles applicatifs (base de données) renvoyés par /userinfo — chargés dans le
  // profil OIDC via loadUserInfo puis stockés ici via setDbRoles().
  const dbRoles = ref<RoleResponse[]>([]);
  // Permission considérée comme "admin" pour l'application.
  const adminPermission = ref<string>(Permission.GROUND_CONTROL_PROJECT_ADMIN);
  // Horodatage du dernier chargement des rôles (utile pour un éventuel cache).
  const rolesLoadedAt = ref<number>(0);

  const access_token = computed(() => authUser.value?.access_token ?? "");

  const userEmail = computed(()  => authUser.value?.profile?.email ?? "");

  const isLoggedIn = computed(() => !!authUser.value);

  const tenantId = computed(
    () => (authUser.value?.profile?.Tenant as string) ?? ""
  );

  const userName = computed(() => {
    const profile = authUser.value?.profile
    const given = (profile?.given_name as string | undefined) ?? ''
    const family = (profile?.family_name as string | undefined) ?? ''
    return `${given} ${family}`.trim()
  })

  // Source unique des rôles/permissions de l'utilisateur (noms).
  const userRoles = computed<string[]>(() => dbRoles.value.map((r) => r.name))

  const isAdmin = computed(() => userRoles.value.includes(adminPermission.value))

  const setUpUserCredentials = (user: User) => {
    authUser.value = user;
  };

  // Renseigne les rôles applicatifs en les récupérant de la BDD.
  const setDbRoles = async () => {
    dbRoles.value =  await Users.getUserRolesUsersEmailRolesGet({path:{email:userEmail.value}})
    rolesLoadedAt.value = Date.now();
  };

  // Vérifie si l'utilisateur possède le rôle / la permission donné.
  const hasRole = (role: string): boolean => userRoles.value.includes(role);

  const clearUserSession = () => {
    authUser.value = null;
    dbRoles.value = [];
    rolesLoadedAt.value = 0;
  };

  return {
    access_token,
    userEmail,
    isLoggedIn,
    tenantId,
    user: authUser,
    userName,
    dbRoles,
    userRoles,
    rolesLoadedAt,
    adminPermission,
    isAdmin,
    setUpUserCredentials,
    setDbRoles,
    hasRole,
    clearUserSession,
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useAuth, import.meta.hot));
}
