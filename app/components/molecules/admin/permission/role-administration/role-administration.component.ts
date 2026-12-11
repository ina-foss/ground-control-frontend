import { defineComponent, ref, computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { useToast } from "primevue/usetoast";

import {
  Users,
  type RoleResponse,
  type CreateRoleRequest,
  type UpdateRoleRequest,
  type UserWithRolesResponse,
} from "@/api/generate";

export default defineComponent({
  name: "RoleAdministration",
  components: {
  },
  setup() {
    const { t, te } = useI18n();
    const toast = useToast();
    const roleDialogVisible = ref(false);
    const deleteRoleDialogVisible = ref(false);
    const saveRoleLoading = ref(false);
    const deleteRoleLoading = ref(false);
    const isEditMode = ref(false);
    const roleToDelete = ref<RoleResponse | null>(null);
    const editingRoleId = ref<number | null>(null);
    const pageSize = ref(20);

    const roleForm = ref<CreateRoleRequest | UpdateRoleRequest>({
      name: "",
      description: null,
    });

    const pageTitle = computed(
      () => `${t("admin.roles.title")} - Ground-Control | INA`,
    );

    useHead({
      title: pageTitle,
    });


    const {
      data: roles,
      error,
      status: rolesStatus,
      execute: loadRoles,
    } = useAsyncData("admin-role-administration-roles", async () =>
      Users.listRolesRolesGet({}),
    );

    const isLoadingRoles = computed<boolean>(
      () => rolesStatus.value === "pending",
    );

    // L'API des rôles ne renvoie pas leurs membres : on charge les utilisateurs
    // et on construit l'association rôle -> utilisateurs côté client.
    const users = ref<UserWithRolesResponse[]>([]);

    const loadUsers = async () => {
      try {
        const res = await Users.listUsersUsersGet({
          query: { page: 0, page_size: 100 },
        });
        users.value = res.items;
      } catch {
        users.value = [];
      }
    };

    // Map : nom de rôle -> emails des utilisateurs possédant ce rôle.
    const usersByRole = computed<Record<string, string[]>>(() => {
      const map: Record<string, string[]> = {};
      for (const user of users.value) {
        for (const role of user.roles ?? []) {
          (map[role.name] ??= []).push(user.email);
        }
      }
      return map;
    });

    // `role.description` is an i18n translation key resolved by the
    // front-end (the back-end never serves display text, see IAGC-993).
    // A key missing from the catalog falls back to the role's name instead
    // of leaking the raw technical key to the user.
    const describeRole = (role: RoleResponse): string | null => {
      if (!role.description) return null;
      if (te(role.description)) return t(role.description);
      console.warn(
        `[roles] Missing i18n translation for key "${role.description}"`,
      );
      return role.name;
    };

    const openCreateRoleDialog = () => {
      isEditMode.value = false;
      editingRoleId.value = null;
      roleForm.value = {
        name: "",
        description: null,
      };
      roleDialogVisible.value = true;
    };

    const openEditRoleDialog = (role: RoleResponse) => {
      isEditMode.value = true;
      editingRoleId.value = role.id;
      roleForm.value = {
        name: role.name,
        description: role.description,
      };
      roleDialogVisible.value = true;
    };


    const saveRole = async () => {
      try {
        saveRoleLoading.value = true;
        if (isEditMode.value && editingRoleId.value !== null) {
          await Users.updateRoleRolesRoleIdPut({
            path: { role_id: editingRoleId.value },
            body: roleForm.value as UpdateRoleRequest,
          });

          toast.add({
            severity: "success",
            summary: t("common.success"),
            detail: t("admin.roles.updateRoleSuccess"),
            life: 3000,
          });
        } else {
          await Users.createRoleRolesPost({
            body: roleForm.value as CreateRoleRequest,
          });
          toast.add({
            severity: "success",
            summary: t("common.success"),
            detail: t("admin.roles.createRoleSuccess"),
            life: 3000,
          });
        }
        await loadRoles();
        roleDialogVisible.value = false;
      } catch {
        const errorMessage = isEditMode.value
          ? t("admin.roles.updateRoleError")
          : t("admin.roles.createRoleError");

        toast.add({
          severity: "error",
          summary: t("common.error"),
          detail: errorMessage,
          life: 5000,
        });
      } finally {
        saveRoleLoading.value = false;
      }
    };

    const openDeleteRoleDialog = (role: RoleResponse) => {
      roleToDelete.value = role;
      deleteRoleDialogVisible.value = true;
    };

    const deleteRole = async () => {
      if (roleToDelete.value?.id == null) return;

      try {
        deleteRoleLoading.value = true;
        await Users.deleteRoleRolesRoleIdDelete({
          path: { role_id: roleToDelete.value.id },
        });

        toast.add({
          severity: "success",
          summary: t("common.success"),
          detail: t("admin.roles.deleteRoleSuccess"),
          life: 3000,
        });
        await loadRoles();
        deleteRoleDialogVisible.value = false;
        roleToDelete.value = null;
      } catch {
        toast.add({
          severity: "error",
          summary: t("common.error"),
          detail: t("admin.roles.deleteRoleError"),
          life: 5000,
        });
      } finally {
        deleteRoleLoading.value = false;
      }
    };

    onMounted(async () => {
      await Promise.all([loadRoles(), loadUsers()]);
    });

    return {
      roles,
      usersByRole,
      roleDialogVisible,
      deleteRoleDialogVisible,
      rolesStatus,
      isLoadingRoles,
      error,
      saveRoleLoading,
      deleteRoleLoading,
      isEditMode,
      roleToDelete,
      roleForm,
      pageSize,
      describeRole,
      openCreateRoleDialog,
      openEditRoleDialog,
      openDeleteRoleDialog,
      saveRole,
      deleteRole,
    };
  },
});
