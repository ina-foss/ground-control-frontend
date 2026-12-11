import { expect, describe, it, vi, beforeEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createI18n } from 'vue-i18n'
import { Permission } from '~/api/generate'
import { USER_PROFILES } from '~/helpers/userProfiles'
import UserRoleManagement from '~/components/molecules/admin/permission/user-role-management/user-role-management.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'fr',
  messages: {
    fr: {
      admin: {
        users: {
          profilePlaceholder: 'Choisir un profil',
          profiles: { custom: 'Personnalisé' },
        },
      },
    },
  },
})

const ACCESS_CONTROL_PERMISSION = Permission.GROUND_CONTROL_ACCESS_CONTROL_MANAGE

// Derived from the real profile definitions (app/helpers/userProfiles.ts) so
// these fixtures can't drift from the actual super-admin / project-admin
// permission lists.
const SUPER_ADMIN_PERMISSION_NAMES = USER_PROFILES.find((p) => p.key === 'superAdmin')!.permissions([])
const PROJECT_ADMIN_PERMISSION_NAMES = USER_PROFILES.find((p) => p.key === 'projectAdmin')!.permissions([])

const toastAdd = vi.fn()
mockNuxtImport('useToast', () => () => ({ add: toastAdd }))

// Mock the generated hey-api client (`Users` class).
const apiMocks = vi.hoisted(() => ({
  replaceRolesByNameUsersEmailRolesUpdatePut: vi.fn().mockResolvedValue({}),
}))

vi.mock('~/api/generate/sdk.gen', async (importOriginal) => {
  const original: any = await importOriginal()
  return {
    ...original,
    Users: {
      replaceRolesByNameUsersEmailRolesUpdatePut:
        apiMocks.replaceRolesByNameUsersEmailRolesUpdatePut,
    },
  }
})

const baseUser = {
  email: 'john@ina.fr',
  firstname: 'John',
  lastname: 'Doe',
  is_active: true,
  roles: [{ id: 2, name: 'viewer' }],
}

const availableRoles = SUPER_ADMIN_PERMISSION_NAMES.map((name, index) => ({
  id: index + 1,
  name,
}))

const projectAdminRoles = availableRoles.filter((role) =>
  PROJECT_ADMIN_PERMISSION_NAMES.includes(role.name),
)

const mountComponent = (user: any = baseUser) =>
  mountSuspended(UserRoleManagement, {
    props: { user, availableRoles },
    global: { plugins: [i18n], stubs: { teleport: true } },
  })

describe('user-role-management.vue', () => {
  let wrapper: VueWrapper

  beforeEach(async () => {
    toastAdd.mockClear()
    apiMocks.replaceRolesByNameUsersEmailRolesUpdatePut.mockClear()
    apiMocks.replaceRolesByNameUsersEmailRolesUpdatePut.mockResolvedValue({})
    wrapper = await mountComponent()
  })

  it('mounts and displays the user email', () => {
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.text()).toContain('john@ina.fr')
  })

  it('initializes selected roles from the user props', () => {
    expect(wrapper.vm.selectedRoles).toHaveLength(1)
    expect(wrapper.vm.selectedRoles[0].name).toBe('viewer')
    expect(wrapper.vm.selectedProfileKey).toBe('custom')
  })

  it('detects the super admin profile when the user has every available role', async () => {
    wrapper = await mountComponent({
      ...baseUser,
      roles: [...availableRoles],
    })
    expect(wrapper.vm.selectedProfileKey).toBe('superAdmin')
  })

  it('detects the project admin profile when the user has every role except access-control', async () => {
    wrapper = await mountComponent({
      ...baseUser,
      roles: projectAdminRoles,
    })
    expect(wrapper.vm.selectedProfileKey).toBe('projectAdmin')
  })

  it('grants every available role when the super admin profile is selected', async () => {
    wrapper.vm.selectedProfileKey = 'superAdmin'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.selectedRoles).toHaveLength(availableRoles.length)
    expect(
      availableRoles.every((available) =>
        wrapper.vm.selectedRoles.some((r: any) => r.name === available.name),
      ),
    ).toBe(true)
  })

  it('excludes access-control when the project admin profile is selected', async () => {
    wrapper.vm.selectedProfileKey = 'projectAdmin'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.selectedRoles).toHaveLength(projectAdminRoles.length)
    expect(
      wrapper.vm.selectedRoles.some(
        (r: any) => r.name === ACCESS_CONTROL_PERMISSION,
      ),
    ).toBe(false)
  })

  it('falls back to custom (not the default annotator profile) when the picked profile has no achievable permissions', async () => {
    // Simulate a catalog where "onboardingAnnotator"'s only permission
    // (project:read_all) hasn't been seeded as an assignable role yet.
    const incompleteRoles = availableRoles.filter(
      (role) => role.name !== Permission.GROUND_CONTROL_PROJECT_READ_ALL,
    )
    wrapper = await mountSuspended(UserRoleManagement, {
      props: { user: baseUser, availableRoles: incompleteRoles },
      global: { plugins: [i18n], stubs: { teleport: true } },
    })

    wrapper.vm.selectedProfileKey = 'onboardingAnnotator'
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.selectedRoles).toHaveLength(0)
    // Must NOT silently show "continuousAnnotator" — that would look like
    // the click was ignored or switched to a different profile.
    expect(wrapper.vm.selectedProfileKey).toBe('custom')
  })

  it('falls back to the custom profile once roles are edited manually', async () => {
    wrapper.vm.selectedProfileKey = 'superAdmin'
    await wrapper.vm.$nextTick()

    wrapper.vm.selectedRoles = [{ id: 2, name: 'viewer' }]
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.selectedProfileKey).toBe('custom')
  })

  it('renders the "Personnalisé" label (not the placeholder) once roles no longer match any profile', async () => {
    wrapper.vm.selectedProfileKey = 'superAdmin'
    await wrapper.vm.$nextTick()

    wrapper.vm.selectedRoles = [{ id: 2, name: 'viewer' }]
    await wrapper.vm.$nextTick()

    const select = wrapper.find('[data-testid="select-profile"]')
    expect(select.text()).toContain('Personnalisé')
    expect(select.text()).not.toContain('Choisir un profil')
  })

  it('re-detects the matching profile when a manual edit lands back on another preset', async () => {
    wrapper.vm.selectedProfileKey = 'superAdmin'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.selectedProfileKey).toBe('superAdmin')

    // Manually editing the roles to exactly the project-admin set should be
    // re-detected, even though the dropdown was never set to "projectAdmin".
    wrapper.vm.selectedRoles = projectAdminRoles
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.selectedProfileKey).toBe('projectAdmin')
  })

  it('saves roles via replaceRolesByNameUsersEmailRolesUpdatePut and emits', async () => {
    await wrapper.vm.saveRoles()
    await flushPromises()

    expect(
      apiMocks.replaceRolesByNameUsersEmailRolesUpdatePut,
    ).toHaveBeenCalledWith({
      path: { email: 'john@ina.fr' },
      body: { role_names: ['viewer'] },
    })
    expect(wrapper.emitted()).toHaveProperty('rolesUpdated')
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' }),
    )
  })

  it('surfaces an error message when saving fails', async () => {
    apiMocks.replaceRolesByNameUsersEmailRolesUpdatePut.mockRejectedValueOnce({
      body: { detail: 'not allowed' },
    })

    await wrapper.vm.saveRoles()
    await flushPromises()

    expect(wrapper.vm.errorMessage).toBe('not allowed')
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error' }),
    )
  })
})
