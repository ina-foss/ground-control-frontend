import { expect, describe, it, vi, beforeEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createI18n } from 'vue-i18n'
import { DataTable, Message } from 'primevue'
import UserAdministration from '~/components/molecules/admin/permission/user-administration/user-administration.vue'

const i18n = createI18n({ legacy: false, locale: 'fr' })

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

  it('creates a user via Users.createUserUsersPost', async () => {
    wrapper.vm.openCreateUserDialog()
    await wrapper.vm.$nextTick()
    wrapper.vm.newUser.email = 'new@ina.fr'
    wrapper.vm.newUser.firstname = 'New'

    await wrapper.vm.createUser()
    await flushPromises()

    expect(apiMocks.createUserUsersPost).toHaveBeenCalledWith({
      body: { email: 'new@ina.fr', firstname: 'New', lastname: '', role_ids: [] },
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
    expect(wrapper.vm.filters).toEqual({ email: '', firstname: '', lastname: '' })
  })
})
