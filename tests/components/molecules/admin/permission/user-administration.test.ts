import { expect, describe, it, vi, beforeEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createI18n } from 'vue-i18n'
import { DataTable, Message } from 'primevue'
import { USER_PROFILES } from '~/helpers/userProfiles'
import UserAdministration from '~/components/molecules/admin/permission/user-administration/user-administration.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'fr',
  messages: {
    fr: {
      admin: {
        users: {
          profiles: {
            projectAdmin: 'Admin projet',
            continuousAnnotator: 'Annotateur en contrôle continu',
            custom: 'Personnalisé',
          },
        },
      },
    },
  },
})

// Derived from the real profile definitions (app/helpers/userProfiles.ts) so
// these fixtures can't drift from the actual permission lists.
const PROJECT_ADMIN_PERMISSION_NAMES = USER_PROFILES.find((p) => p.key === 'projectAdmin')!.permissions([])
const SUPER_ADMIN_PERMISSION_NAMES = USER_PROFILES.find((p) => p.key === 'superAdmin')!.permissions([])

// Exact permission set of the "projectAdmin" preset.
const PROJECT_ADMIN_ROLES = PROJECT_ADMIN_PERMISSION_NAMES.map((name, index) => ({
  id: index + 1,
  name,
}))
// Strictly larger than the project-admin set (includes access-control and
// others), so the two profiles stay distinguishable.
const AVAILABLE_ROLES = SUPER_ADMIN_PERMISSION_NAMES.map((name, index) => ({
  id: index + 1,
  name,
}))

// Reactive fixtures driving the mocked `useAsyncData` return value.
const mockUsers = ref<any[]>([])
const mockError = ref<any>(undefined)
const mockStatus = ref('success')
const execute = vi.fn()

const toastAdd = vi.fn()
mockNuxtImport('useToast', () => () => ({ add: toastAdd }))

mockNuxtImport('useAsyncData', () => {
  return () => ({ data: mockUsers, error: mockError, status: mockStatus, execute })
})

// Mock the generated hey-api client (`Users` class).
const apiMocks = vi.hoisted(() => ({
  listUsersUsersGet: vi.fn().mockResolvedValue({ items: [], total: 0, page: 0 }),
  listRolesRolesGet: vi.fn().mockResolvedValue([]),
  createUserUsersPost: vi.fn().mockResolvedValue({ email: 'new@ina.fr' }),
  deleteUserUsersEmailDelete: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('~/api/generate/sdk.gen', async (importOriginal) => {
  const original: any = await importOriginal()
  return {
    ...original,
    Users: {
      listUsersUsersGet: apiMocks.listUsersUsersGet,
      listRolesRolesGet: apiMocks.listRolesRolesGet,
      createUserUsersPost: apiMocks.createUserUsersPost,
      deleteUserUsersEmailDelete: apiMocks.deleteUserUsersEmailDelete,
    },
  }
})

const mountComponent = () =>
  mountSuspended(UserAdministration, {
    global: {
      plugins: [i18n],
      // Le dialog de gestion des rôles embarque UserRoleManagement : on le stub
      // pour isoler ce composant.
      stubs: { teleport: true, UserRoleManagement: true },
    },
  })

describe('user-administration.vue', () => {
  let wrapper: VueWrapper

  beforeEach(async () => {
    mockError.value = undefined
    mockStatus.value = 'success'
    apiMocks.listRolesRolesGet.mockResolvedValue(AVAILABLE_ROLES)
    mockUsers.value = [
      {
        email: 'john@ina.fr',
        firstname: 'John',
        lastname: 'Doe',
        is_active: true,
        created_at: '2025-01-01T00:00:00',
        roles: [{ id: 1, name: 'admin' }],
      },
      {
        email: 'jane@ina.fr',
        firstname: 'Jane',
        lastname: 'Roe',
        is_active: false,
        created_at: '2025-01-02T00:00:00',
        roles: [],
      },
    ]
    toastAdd.mockClear()
    execute.mockClear()
    Object.values(apiMocks).forEach((m) => m.mockClear())
    wrapper = await mountComponent()
  })

  it('mounts and shows the page title', () => {
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.text()).toContain('admin.users.title')
  })

  it('loads available roles on mount via Users.listRolesRolesGet', () => {
    expect(apiMocks.listRolesRolesGet).toHaveBeenCalledWith({})
  })

  it('passes the loaded users to the DataTable', () => {
    const table = wrapper.findComponent(DataTable)
    expect(table.exists()).toBe(true)
    expect(table.props('value')).toHaveLength(2)
  })

  it('no longer renders the user-lists column', () => {
    // Fonctionnalité "User Lists" retirée (pas d'API).
    expect(wrapper.text()).not.toContain('admin.userLists.columns.lists')
  })

  it('renders the "created_by" (Ajouté par) and "last_login_at" columns', () => {
    // Les entêtes utilisent les clés i18n (aucun message chargé dans les tests).
    expect(wrapper.text()).toContain('admin.users.columns.created_by')
    expect(wrapper.text()).toContain('admin.users.columns.last_login_at')
  })

  it('shows an inline error message when loading fails', async () => {
    mockStatus.value = 'error'
    mockError.value = { message: 'boom' }
    wrapper = await mountComponent()
    expect(wrapper.findComponent(Message).exists()).toBe(true)
  })

  it('defaults the new-user profile to "onboardingAnnotator" when opening the create dialog', async () => {
    wrapper.vm.openCreateUserDialog()
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.newUserProfileKey).toBe('onboardingAnnotator')
  })

  it('pre-fills role_ids with the picked profile\'s achievable permissions', async () => {
    wrapper.vm.openCreateUserDialog()
    await wrapper.vm.$nextTick()

    wrapper.vm.newUserProfileKey = 'projectAdmin'
    await wrapper.vm.$nextTick()

    const expectedIds = AVAILABLE_ROLES
      .filter((role) => PROJECT_ADMIN_PERMISSION_NAMES.includes(role.name))
      .map((role) => role.id)
    expect(wrapper.vm.newUser.role_ids.slice().sort()).toEqual(expectedIds.slice().sort())
  })

  it('creates a user via Users.createUserUsersPost', async () => {
    wrapper.vm.openCreateUserDialog()
    await wrapper.vm.$nextTick()
    wrapper.vm.newUser.email = 'new@ina.fr'
    wrapper.vm.newUser.firstname = 'New'

    await wrapper.vm.createUser()
    await flushPromises()

    expect(apiMocks.createUserUsersPost).toHaveBeenCalledWith({
      body: { email: 'new@ina.fr', firstname: 'New', lastname: '', role_ids: [1] },
    })
    expect(execute).toHaveBeenCalled() // liste rechargée
    expect(wrapper.vm.createUserDialogVisible).toBe(false)
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' }),
    )
  })

  it('deletes a user via Users.deleteUserUsersEmailDelete', async () => {
    wrapper.vm.openDeleteUserDialog({ email: 'jane@ina.fr' })
    await wrapper.vm.$nextTick()

    await wrapper.vm.deleteUser()
    await flushPromises()

    expect(apiMocks.deleteUserUsersEmailDelete).toHaveBeenCalledWith({
      path: { email: 'jane@ina.fr' },
    })
    expect(wrapper.vm.deleteUserDialogVisible).toBe(false)
  })

  it('shows the detected profile as a tag in the users table', async () => {
    mockUsers.value = [
      { ...mockUsers.value[0], roles: PROJECT_ADMIN_ROLES },
      { ...mockUsers.value[1], roles: [] },
    ]
    wrapper = await mountComponent()
    await flushPromises()

    expect(wrapper.text()).toContain('Admin projet')
    // A user with zero roles defaults to the baseline annotator profile,
    // not "Personnalisé".
    expect(wrapper.text()).toContain('Annotateur en contrôle continu')
  })

  it('falls back to the custom profile for roles that match nothing', async () => {
    mockUsers.value = [
      { ...mockUsers.value[1], roles: [{ id: 99, name: 'some-unmatched-role' }] },
    ]
    wrapper = await mountComponent()
    await flushPromises()

    expect(wrapper.text()).toContain('Personnalisé')
  })

  it('opens the role management dialog for the selected user', async () => {
    const user = mockUsers.value[0]
    wrapper.vm.openRoleDialog(user)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.roleDialogVisible).toBe(true)
    expect(wrapper.vm.selectedUser).toEqual(user)
  })

  it('resets pagination and reloads when applying filters', async () => {
    wrapper.vm.filters.email = 'john'
    await wrapper.vm.applyFilters()
    expect(wrapper.vm.currentPage).toBe(0)
    expect(execute).toHaveBeenCalled()
  })

  it('clears filters', async () => {
    wrapper.vm.filters.email = 'john'
    wrapper.vm.filters.firstname = 'J'
    await wrapper.vm.clearFilters()
    expect(wrapper.vm.filters).toEqual({ email: '', firstname: '', lastname: '', profile: '' })
  })

  it('does not apply the profile filter until "Rechercher" is clicked', async () => {
    wrapper.vm.filters.profile = 'projectAdmin'
    await wrapper.vm.$nextTick()

    // Picking a profile in the Select alone must not re-filter the table
    // nor build a roles query yet.
    expect(wrapper.vm.appliedProfileFilter).toBe('')
    expect(wrapper.vm.buildRolesFilter()).toBeUndefined()
  })

  it('builds the roles filter from the achievable permissions of the selected profile once applied', async () => {
    wrapper.vm.filters.profile = 'projectAdmin'
    await wrapper.vm.applyFilters()

    expect(wrapper.vm.buildRolesFilter().slice().sort())
      .toEqual(PROJECT_ADMIN_PERMISSION_NAMES.slice().sort())
  })

  it('has no roles filter to send for profiles with no achievable permission (continuousAnnotator, custom)', async () => {
    wrapper.vm.filters.profile = 'continuousAnnotator'
    await wrapper.vm.applyFilters()
    expect(wrapper.vm.buildRolesFilter()).toBeUndefined()

    wrapper.vm.filters.profile = 'custom'
    await wrapper.vm.applyFilters()
    expect(wrapper.vm.buildRolesFilter()).toBeUndefined()
  })

  it('resets the applied profile filter when clearing filters', async () => {
    wrapper.vm.filters.profile = 'projectAdmin'
    await wrapper.vm.applyFilters()
    expect(wrapper.vm.appliedProfileFilter).toBe('projectAdmin')

    await wrapper.vm.clearFilters()
    expect(wrapper.vm.appliedProfileFilter).toBe('')
  })
})
