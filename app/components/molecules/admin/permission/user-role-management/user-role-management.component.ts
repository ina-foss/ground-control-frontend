import { defineComponent, ref, computed, watch, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import { useToast } from "primevue/usetoast";
import {
  type RoleResponse,
  type UserWithRolesResponse,
  Users,
} from "@/api/generate";

export default defineComponent({
  name: "UserRoleManagement",
  props: {
    user: {
      type: Object as PropType<UserWithRolesResponse>,
      required: true,
      default: () => ({}),
    },
    availableRoles: {
      type: Array as PropType<RoleResponse[]>,
      required: true,
      default: () => [],
    },
  },
  emits: ["rolesUpdated", "close"],
  setup(props, { emit }) {
    const { t } = useI18n();
    const toast = useToast();
    const selectedRoles = ref<RoleResponse[]>([]);
    const currentUserRoles = ref<RoleResponse[]>([]);
    const isSaving = ref(false);
    const errorMessage = ref<string | null>(null);
    const successMessage = ref<string | null>(null);
    const isAdmin = ref<boolean>(false);

    // "Admin" means the user holds every available role. The checkbox is a
    // shortcut to grant/revoke them all at once.
    const hasAllRoles = (roles: RoleResponse[]) =>
      props.availableRoles.length > 0 &&
      props.availableRoles.every((available) =>
        roles.some((role) => role.name === available.name),
      );

    const initializeRoles = () => {
      currentUserRoles.value = props.user.roles ? [...props.user.roles] : [];
      selectedRoles.value = props.user.roles ? [...props.user.roles] : [];
      isAdmin.value = hasAllRoles(currentUserRoles.value);
    };

    initializeRoles();
    watch(
      () => props.user,
      () => {
        initializeRoles();
        errorMessage.value = null;
        successMessage.value = null;
      },
      { deep: true },
    );

    watch(selectedRoles, (newSelectedRoles) => {
      currentUserRoles.value = newSelectedRoles;
      // Keep the toggle in sync when roles are edited via the MultiSelect.
      isAdmin.value = hasAllRoles(newSelectedRoles);
    });

    const hasChanges = computed(() => {
      const currentIds = currentUserRoles.value
        .map((r) => r.name)
        .sort((a, b) => a.localeCompare(b));
      const selectedIds = selectedRoles.value
        .map((r) => r.name)
        .sort((a, b) => a.localeCompare(b));

      return (
        currentIds.length !== selectedIds.length ||
        currentIds.some((name, i) => name !== selectedIds[i])
      );
    });

    const saveRoles = async () => {
      try {
        isSaving.value = true;
        errorMessage.value = null;
        successMessage.value = null;
        await Users.replaceRolesByNameUsersEmailRolesUpdatePut({
          path: { email: props.user.email },
          body: { role_names: selectedRoles.value.map((role) => role.name) },
        });

        successMessage.value = t("admin.users.rolesUpdatedSuccess");

        emit("rolesUpdated");
        toast.add({
          severity: "success",
          summary: t("common.success"),
          detail: t("admin.users.rolesUpdatedSuccess"),
          life: 3000,
        });
      } catch (err: any) {
        errorMessage.value =
          err?.body?.detail || t("admin.users.rolesUpdateError");
        toast.add({
          severity: "error",
          summary: t("common.error"),
          detail: t("admin.users.rolesUpdateError"),
          life: 5000,
        });
      } finally {
        isSaving.value = false;
      }
    };

    const handleAdmin = () => {
      if (isAdmin.value) {
        // Grant every available role.
        selectedRoles.value = [...props.availableRoles];
      } else {
        // Revoke all roles.
        selectedRoles.value = [];
      }
    };

    return {
      selectedRoles,
      currentUserRoles,
      isSaving,
      errorMessage,
      successMessage,
      isAdmin,
      hasChanges,
      saveRoles,
      handleAdmin,
    };
  },
});
