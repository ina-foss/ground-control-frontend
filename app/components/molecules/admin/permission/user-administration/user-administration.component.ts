import { defineComponent, ref, computed, watch, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { useToast } from "primevue/usetoast";
import UserRoleManagement from "../user-role-management/user-role-management.vue";
import {
  type UserWithRolesResponse,
  type RoleResponse,
  type PaginatedUsersResponse,
  type CreateUserRequest,
  Users,
} from "@/api/generate";
import type { PageState } from "primevue";
import type { DataTableSortEvent } from "primevue/datatable";
import {
  USER_PROFILES,
  CUSTOM_USER_PROFILE_KEY,
  getUserProfileColorStyle,
  getUserProfileLabelKey,
  matchUserProfile,
} from "~/helpers/userProfiles";

const DEFAULT_NEW_USER_PROFILE_KEY = "onboardingAnnotator";

type UsersSortedBy =
  | "created_at"
  | "email"
  | "firstname"
  | "lastname"
  | "is_active"
  | "last_login_at";

export default defineComponent({
  name: "UserAdministration",
  components: {
    UserRoleManagement,
  },
  setup() {
    const { t, te } = useI18n();
    const toast = useToast();
    const availableRoles = ref<RoleResponse[]>([]);
    const selectedUser = ref<UserWithRolesResponse | null>(null);
    const roleDialogVisible = ref(false);
    const profileDialogVisible = ref(false);
    const createUserDialogVisible = ref(false);
    const deleteUserDialogVisible = ref(false);
    const createUserLoading = ref(false);
    const deleteUserLoading = ref(false);
    const userToDelete = ref<UserWithRolesResponse | null>(null);
    const currentPage = ref(0);
    const pageSize = ref(20);
    const totalUsers = ref(0);
    const sort_by = ref<UsersSortedBy>("created_at");
    const sort_order = ref<"desc" | "asc">("desc");
    const filters = ref({
      email: "",
      firstname: "",
      lastname: "",
      profile: "",
    });

    // Snapshot of `filters.profile` taken only when "Rechercher" is clicked
    // (`applyFilters`/`clearFilters`), not reactively on every Select change —
    // otherwise `buildRolesFilter`/`filteredUsers` would re-filter as soon as
    // a profile is picked, before the user asks for it.
    const appliedProfileFilter = ref("");

    const profileFilterOptions = computed(() => [
      ...USER_PROFILES.map((profile) => ({ key: profile.key, label: t(profile.labelKey) })),
      { key: CUSTOM_USER_PROFILE_KEY, label: t(getUserProfileLabelKey(CUSTOM_USER_PROFILE_KEY)) },
    ]);

    const buildSearch = (): string | undefined => {
      const search = [
        filters.value.email,
        filters.value.firstname,
        filters.value.lastname,
      ]
        .map((value) => value.trim())
        .filter(Boolean)
        .join(" ");
      return search || undefined;
    };

    const buildRolesFilter = (): string[] | undefined => {
      const profile = USER_PROFILES.find((p) => p.key === appliedProfileFilter.value);
      if (!profile) return undefined;
      const availableNames = new Set(availableRoles.value.map((role) => role.name));
      const names = profile
        .permissions(availableRoles.value)
        .filter((name) => availableNames.has(name));
      return names.length > 0 ? names : undefined;
    };

    const newUser = ref<CreateUserRequest>({
      email: "",
      firstname: "",
      lastname: "",
      role_ids: [],
    });

    // Profile picker for the "create user" dialog, defaulting to the
    // baseline annotator profile. Picking a profile pre-fills `role_ids`
    // with whatever of its permissions actually exist as roles.
    const newUserProfileKey = ref<string>(DEFAULT_NEW_USER_PROFILE_KEY);

    const newUserProfileOptions = computed(() =>
      USER_PROFILES.map((profile) => ({ key: profile.key, label: t(profile.labelKey) })),
    );

    const applyProfileToNewUser = (key: string) => {
      const profile = USER_PROFILES.find((p) => p.key === key);
      if (!profile) return;
      const names = new Set(profile.permissions(availableRoles.value));
      newUser.value.role_ids = availableRoles.value
        .filter((role) => names.has(role.name))
        .map((role) => role.id);
    };

    // Re-applies on `availableRoles` too: if the dialog is opened before the
    // roles catalog finishes loading, the selected profile's role_ids still
    // get filled in once it arrives.
    watch([newUserProfileKey, availableRoles], () => applyProfileToNewUser(newUserProfileKey.value));

    const pageTitle = computed(
      () => `${t("admin.users.title")} - Toolbox | INA`,
    );

    useHead({
      title: pageTitle,
    });

    const {
      data: users,
      error,
      status: listUsersStatus,
      execute: loadUsers,
    } = useAsyncData("admin-user-administration-users", async () => {
      const response: PaginatedUsersResponse = await Users.listUsersUsersGet({
        query: {
          page: currentPage.value,
          page_size: pageSize.value,
          search: buildSearch(),
          sort_by: sort_by.value,
          sort_order: sort_order.value,
          roles: buildRolesFilter(),
        },
      });
      totalUsers.value = response.total;
      currentPage.value = response.page;
      return response.items;
    });

    const userProfileKey = (user: UserWithRolesResponse): string =>
      matchUserProfile(user.roles ?? [], availableRoles.value);

    // `roles` (via `buildRolesFilter`) narrows the server-side query to users
    // holding at least one role of the selected profile, but that's an OR
    // match: a superAdmin also holds every projectAdmin role, so it comes
    // back when filtering for either. This exact match on the resolved
    // profile (see `userProfileKey`) rules those false positives back out
    // on the current page. It's also the only filter left for profiles with
    // no role to send to the server (continuousAnnotator, custom).
    const filteredUsers = computed(() => {
      if (!appliedProfileFilter.value) return users.value ?? [];
      return (users.value ?? []).filter(
        (user) => userProfileKey(user) === appliedProfileFilter.value,
      );
    });

    // `role.description` is an i18n translation key resolved by the
    // front-end (the back-end never serves display text, see IAGC-993).
    // A key missing from the catalog falls back to the role's name instead
    // of leaking the raw technical key to the user.
    const describeRole = (role: RoleResponse): string => {
      if (!role.description) return role.name;
      if (te(role.description)) return t(role.description);
      return role.name;
    };

    const loadAvailableRoles = async () => {
      try {
        availableRoles.value = await Users.listRolesRolesGet({});
      } catch {
        availableRoles.value = [];
      }
    };

    const openRoleDialog = (user: UserWithRolesResponse) => {
      selectedUser.value = user;
      roleDialogVisible.value = true;
    };

    const openProfileDialog = (user: UserWithRolesResponse) => {
      selectedUser.value = user;
      profileDialogVisible.value = true;
    };

    const onPageChange = (event: any) => {
      currentPage.value = event.page; 
      loadUsers();
    };

    const onSort = (event: DataTableSortEvent) => {
      if (event.sortField) {
        sort_by.value = event.sortField as UsersSortedBy;
        sort_order.value = event.sortOrder === 1 ? "asc" : "desc";
        currentPage.value = 0; 
        loadUsers();
      }
    };

    const onRolesUpdated = async () => {
      await loadUsers();
      roleDialogVisible.value = false;
    };

    const openCreateUserDialog = () => {
      newUser.value = {
        email: "",
        firstname: "",
        lastname: "",
        role_ids: [],
      };
      newUserProfileKey.value = DEFAULT_NEW_USER_PROFILE_KEY;
      applyProfileToNewUser(DEFAULT_NEW_USER_PROFILE_KEY);
      createUserDialogVisible.value = true;
    };

    const createUser = async () => {
      try {
        createUserLoading.value = true;
        await Users.createUserUsersPost({ body: newUser.value });
        await loadUsers();

        toast.add({
          severity: "success",
          summary: t("common.success"),
          detail: t("admin.users.createUserSuccess"),
          life: 3000,
        });
        createUserDialogVisible.value = false;
      } catch {
        toast.add({
          severity: "error",
          summary: t("common.error"),
          detail: t("admin.users.createUserError"),
          life: 5000,
        });
      } finally {
        createUserLoading.value = false;
      }
    };

    const applyFilters = async () => {
      appliedProfileFilter.value = filters.value.profile;
      currentPage.value = 0;
      await loadUsers();
    };

    const clearFilters = async () => {
      filters.value = {
        email: "",
        firstname: "",
        lastname: "",
        profile: "",
      };
      appliedProfileFilter.value = "";
      currentPage.value = 0;
      await loadUsers();
    };

    const openDeleteUserDialog = (user: UserWithRolesResponse) => {
      userToDelete.value = user;
      deleteUserDialogVisible.value = true;
    };

    const deleteUser = async () => {
      if (!userToDelete.value) return;

      try {
        deleteUserLoading.value = true;
        await Users.deleteUserUsersEmailDelete({
          path: { email: userToDelete.value.email },
        });

        toast.add({
          severity: "success",
          summary: t("common.success"),
          detail: t("admin.users.deleteUserSuccess"),
          life: 3000,
        });
        await loadUsers();
        deleteUserDialogVisible.value = false;
        userToDelete.value = null;
      } catch {
        toast.add({
          severity: "error",
          summary: t("common.error"),
          detail: t("admin.users.deleteUserError"),
          life: 5000,
        });
      } finally {
        deleteUserLoading.value = false;
      }
    };

    const handlePage = async (event: PageState) => {
      currentPage.value = event.page;
      pageSize.value = event.rows;
      await loadUsers();
    };

    onMounted(async () => {
      await Promise.all([loadUsers(), loadAvailableRoles()]);
    });

    return {
      users,
      filteredUsers,
      profileFilterOptions,
      availableRoles,
      selectedUser,
      roleDialogVisible,
      createUserDialogVisible,
      deleteUserDialogVisible,
      listUsersStatus,
      error,
      createUserLoading,
      deleteUserLoading,
      newUser,
      newUserProfileKey,
      newUserProfileOptions,
      userToDelete,
      currentPage,
      pageSize,
      totalUsers,
      sort_by,
      sort_order,
      filters,
      appliedProfileFilter,
      buildRolesFilter,
      userProfileKey,
      describeRole,
      getUserProfileLabelKey,
      getUserProfileColorStyle,
      profileDialogVisible,
      openRoleDialog,
      openProfileDialog,
      openCreateUserDialog,
      openDeleteUserDialog,
      createUser,
      deleteUser,
      onPageChange,
      onSort,
      onRolesUpdated,
      applyFilters,
      clearFilters,
      handlePage,
    };
  },
});
