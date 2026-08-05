import { defineComponent, ref, computed, onMounted } from "vue";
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
    const { t } = useI18n();
    const toast = useToast();
    const availableRoles = ref<RoleResponse[]>([]);
    const selectedUser = ref<UserWithRolesResponse | null>(null);
    const roleDialogVisible = ref(false);
    const rolesListDialogVisible = ref(false);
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
    });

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

    const newUser = ref<CreateUserRequest>({
      email: "",
      firstname: "",
      lastname: "",
      role_ids: [],
    });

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
        },
      });
      totalUsers.value = response.total;
      currentPage.value = response.page;
      return response.items;
    });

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

    const openRolesListDialog = (user: UserWithRolesResponse) => {
      selectedUser.value = user;
      rolesListDialogVisible.value = true;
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
      currentPage.value = 0; 
      await loadUsers();
    };

    const clearFilters = async () => {
      filters.value = {
        email: "",
        firstname: "",
        lastname: "",
      };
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
      availableRoles,
      selectedUser,
      roleDialogVisible,
      rolesListDialogVisible,
      createUserDialogVisible,
      deleteUserDialogVisible,
      listUsersStatus,
      error,
      createUserLoading,
      deleteUserLoading,
      newUser,
      userToDelete,
      currentPage,
      pageSize,
      totalUsers,
      sort_by,
      sort_order,
      filters,
      openRoleDialog,
      openRolesListDialog,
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
