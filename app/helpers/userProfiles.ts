import { Permission, type RoleResponse } from "~/api/generate";

// A "profile" is a named shortcut for a known combination of permissions,
// used both to pre-fill the roles MultiSelect in the role-management dialog
// and to label a user's current permission set in the users table.
export interface UserProfile {
  key: string;
  labelKey: string;
  permissions: (availableRoles: RoleResponse[]) => string[];
}

// Every permission except access-control management.
const ADMIN_PERMISSIONS: string[] = [
  //project
  Permission.GROUND_CONTROL_PROJECT_READ_ALL,
  //task
  Permission.GROUND_CONTROL_TASK_CREATE,
  Permission.GROUND_CONTROL_TASK_DELETE,
  Permission.GROUND_CONTROL_TASK_ACTIVATE,
  Permission.GROUND_CONTROL_TASK_UPDATE_EXPIRATION_DATE,
  //annotation
  Permission.GROUND_CONTROL_ANNOTATION_REVIEW,
];

// Every permission, including access-control management.
const SUPER_ADMIN_PERMISSIONS: string[] = [
  ...ADMIN_PERMISSIONS,
  //project
  Permission.GROUND_CONTROL_PROJECT_CREATE,
  Permission.GROUND_CONTROL_PROJECT_DELETE,
  Permission.GROUND_CONTROL_PROJECT_FINISH,
  Permission.GROUND_CONTROL_PROJECT_ARCHIVE,
  Permission.GROUND_CONTROL_PROJECT_UNARCHIVE,
  Permission.GROUND_CONTROL_PROJECT_UPDATE,
  //step
  Permission.GROUND_CONTROL_STEP_DELETE,
  //plugin
  Permission.GROUND_CONTROL_PLUGIN_CREATE,
  Permission.GROUND_CONTROL_PLUGIN_DELETE,
  Permission.GROUND_CONTROL_PLUGIN_UPDATE,
  //manage roles
  Permission.GROUND_CONTROL_ACCESS_CONTROL_MANAGE,
];

// `SUPER_ADMIN_PERMISSIONS` is built from `[...ADMIN_PERMISSIONS, ...]`, so
// holding every permission in `ADMIN_PERMISSIONS` is necessary for either
// admin profile — a catalog-independent (no need for the full `availableRoles`
// list) way for regular app pages to check "is this user Admin projet or
// Super admin" without loading the roles catalog.
export const isAdminOrSuperAdminProfile = (
  hasRole: (permission: string) => boolean,
): boolean => ADMIN_PERMISSIONS.every(hasRole);

export const isSuperAdminProfile = (
  hasRole: (permission: string) => boolean,
): boolean => SUPER_ADMIN_PERMISSIONS.every(hasRole);

const ONBOARDING_ANNOTATOR_PERMISSIONS: string[] = [
  Permission.GROUND_CONTROL_PROJECT_READ_ALL
];

export const isOnboardingAnnotatorProfile = (
  hasRole: (permission: string) => boolean,
): boolean => ONBOARDING_ANNOTATOR_PERMISSIONS.every(hasRole);

const CONTINUOUS_ANNOTATOR_PERMISSIONS: string[] = [
];

// Returns true when the user's permissions exactly match
// `CONTINUOUS_ANNOTATOR_PERMISSIONS`. While that list is still empty (not
// filled in yet), falls back to the inverse of project:read_all — the
// permission shared by the 3 other profiles — so this never vacuously
// grants "can browse everything" to a user with zero permissions.
export const isContinuousAnnotatorProfile = (
  hasRole: (permission: string) => boolean,
): boolean => {
  if (CONTINUOUS_ANNOTATOR_PERMISSIONS.length === 0) {
    return !hasRole(Permission.GROUND_CONTROL_PROJECT_READ_ALL);
  }
  return CONTINUOUS_ANNOTATOR_PERMISSIONS.every(hasRole);
};

export const USER_PROFILES: UserProfile[] = [
  {
    key: "superAdmin",
    labelKey: "admin.users.profiles.superAdmin",
    permissions: () => SUPER_ADMIN_PERMISSIONS,
  },
  {
    key: "projectAdmin",
    labelKey: "admin.users.profiles.projectAdmin",
    permissions: () => ADMIN_PERMISSIONS,
  },
  {
    key: "onboardingAnnotator",
    labelKey: "admin.users.profiles.onboardingAnnotator",
    permissions: () => ONBOARDING_ANNOTATOR_PERMISSIONS,
  },
  {
    key: "continuousAnnotator",
    labelKey: "admin.users.profiles.continuousAnnotator",
    permissions: () => CONTINUOUS_ANNOTATOR_PERMISSIONS,
  },
];

export const CUSTOM_USER_PROFILE_KEY = "custom";
const CUSTOM_USER_PROFILE_LABEL_KEY = "admin.users.profiles.custom";

// The baseline annotator profile: a user with no roles at all defaults here
// instead of "Personnalisé". Any role combination that actually matches a
// different profile (onboarding annotator, project admin, super admin) still
// takes priority — this is only the fallback when nothing else matches.
const DEFAULT_PROFILE_KEY = "continuousAnnotator";

// Finds the profile whose permission set exactly matches the given roles,
// falling back to `DEFAULT_PROFILE_KEY` when the user has no roles, or
// `CUSTOM_USER_PROFILE_KEY` when they have roles that match nothing.
//
// `applyDefaultForEmptyRoles` controls that first fallback. It must stay
// `true` for a *persisted* user row (a brand-new user really has 0 roles,
// and defaulting to "Annotateur en contrôle continu" is the intended
// product behaviour) but must be `false` for the live Select in the
// role-management dialog: picking "Annotateur prise en main" or "...en
// contrôle continu" currently selects 0 roles because none of their
// permissions exist yet as assignable roles in the backend catalog — with
// the default applied there, that 0-role result would silently display as
// "Annotateur en contrôle continu" even when "prise en main" was clicked,
// which looks like the Select ignored the click. Falling back to "custom"
// instead makes that catalog gap visible rather than masking it.
export const matchUserProfile = (
  roles: RoleResponse[],
  availableRoles: RoleResponse[],
  { applyDefaultForEmptyRoles = true }: { applyDefaultForEmptyRoles?: boolean } = {},
): string => {
  if (roles.length === 0) {
    return applyDefaultForEmptyRoles ? DEFAULT_PROFILE_KEY : CUSTOM_USER_PROFILE_KEY;
  }

  // Without the permission catalog, "every permission" would vacuously match
  // a user with zero roles too — bail out to "custom" instead of guessing.
  if (availableRoles.length === 0) return CUSTOM_USER_PROFILE_KEY;

  const availableNames = new Set(availableRoles.map((role) => role.name));
  const currentNames = new Set(roles.map((role) => role.name));
  const matching = USER_PROFILES.find((profile) => {
    // Only require the permissions that actually exist as assignable roles —
    // a profile a user picked in the Select shouldn't show as "Personnalisé"
    // just because the backend hasn't seeded one of its permissions as a
    // role yet (that permission could never have been selected anyway).
    const names = profile
      .permissions(availableRoles)
      .filter((name) => availableNames.has(name));
    // A profile with no achievable permissions would vacuously match a
    // user with zero roles — never treat that as a real match.
    if (names.length === 0) return false;
    return (
      names.length === currentNames.size &&
      names.every((name) => currentNames.has(name))
    );
  });
  return matching?.key ?? CUSTOM_USER_PROFILE_KEY;
};

export const getUserProfileLabelKey = (key: string): string =>
  USER_PROFILES.find((profile) => profile.key === key)?.labelKey ??
  CUSTOM_USER_PROFILE_LABEL_KEY;

// The app's custom PrimeVue preset (theme/dsina-preset.ts) doesn't vary Tag
// colors by `severity` — every severity renders identically. So profile tags
// get their own outlined pastel palette: a light wash with a border and bold
// text in the same, darker hue. The chip deliberately stays light in both
// themes so the 4 profiles remain recognizable at a glance in either mode.
interface ProfileTagStyle {
  backgroundColor: string;
  color: string;
  border: string;
  borderRadius: string;
  fontWeight: number;
}

const outlinedChipStyle = (
  background: string,
  accent: string,
  text: string,
): ProfileTagStyle => ({
  backgroundColor: background,
  color: text,
  border: `1px solid ${accent}`,
  borderRadius: "4px",
  fontWeight: 700,
});

export const getUserProfileColorStyle = (key: string): ProfileTagStyle => {
  switch (key) {
    case "superAdmin":
      return outlinedChipStyle("#e4e1f4", "#7c74b4", "#5e5896");
    case "projectAdmin":
      return outlinedChipStyle("#e2f3fb", "#4a9cc4", "#357596");
    case "onboardingAnnotator":
      return outlinedChipStyle("#fdf1dc", "#b88a3a", "#8f6420");
    case "continuousAnnotator":
      return outlinedChipStyle("#f2faf1", "#5ba05b", "#467a3c");
    default:
      return outlinedChipStyle("#f1f2f4", "#9aa1ab", "#525a66");
  }
};
