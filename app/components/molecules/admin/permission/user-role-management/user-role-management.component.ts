import { defineComponent, ref, computed, watch, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import { useToast } from "primevue/usetoast";
import { type RoleResponse, type UserWithRolesResponse, Users } from "@/api/generate";
import {
  USER_PROFILES,
  getUserProfileLabelKey,
  matchUserProfile,
} from "~/helpers/userProfiles";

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

    // "Personnalisé" is intentionally not in this list: it must never be a
    // pickable dropdown row, only a displayed state (see profileLabel below).
    // A PrimeVue option with `disabled: true` can't be picked either, but it
    // also can't ever be resolved as the *selected* option, so the Select
    // would fall back to the placeholder instead of showing "Personnalisé".
    const profileOptions = computed(() =>
      USER_PROFILES.map((profile) => ({ key: profile.key, label: t(profile.labelKey) })),
    );

    // Renders the Select's current value ourselves (via the #value slot)
    // instead of relying on PrimeVue's built-in label resolution, since the
    // "custom" state has no corresponding entry in `profileOptions`.
    const profileLabel = (value: string | null, placeholder: string): string =>
      value ? t(getUserProfileLabelKey(value)) : placeholder;

    const selectedProfileKey = computed<string>({
      // Don't default a 0-role result to "continuousAnnotator" here: that
      // default is meant for a brand-new persisted user, not for "the
      // profile I just clicked has no achievable permissions in the
      // catalog" (see matchUserProfile's doc comment).
      get: () =>
        matchUserProfile(selectedRoles.value, props.availableRoles, {
          applyDefaultForEmptyRoles: false,
        }),
      set: (key: string) => {
        const profile = USER_PROFILES.find((p) => p.key === key);
        if (!profile) return;
        const names = new Set(profile.permissions(props.availableRoles));
        selectedRoles.value = props.availableRoles.filter((role) =>
          names.has(role.name),
        );
      },
    });

    const initializeRoles = () => {
      currentUserRoles.value = props.user.roles ? [...props.user.roles] : [];
      selectedRoles.value = props.user.roles ? [...props.user.roles] : [];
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

        const wasSuperAdmin =
          matchUserProfile(props.user.roles ?? [], props.availableRoles) === "superAdmin";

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

        const authStore = useAuth();
        const isSelf = props.user.email === authStore.userEmail;
        if (isSelf && wasSuperAdmin && selectedProfileKey.value !== "superAdmin") {
          
          useService().$auth.logout();
        }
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

    return {
      selectedRoles,
      currentUserRoles,
      isSaving,
      errorMessage,
      successMessage,
      profileOptions,
      profileLabel,
      selectedProfileKey,
      hasChanges,
      saveRoles,
    };
  },
});
