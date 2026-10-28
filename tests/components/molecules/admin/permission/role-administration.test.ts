import { expect, describe, it, vi, beforeEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createI18n } from 'vue-i18n'
import { DataTable, Message } from 'primevue'
import RoleAdministration from '~/components/molecules/admin/permission/role-administration/role-administration.vue'

const i18n = createI18n({ legacy: false, locale: 'fr' })

// Reactive fixtures driving the mocked `useAsyncData` return value.
const mockRoles = ref<any[]>([])
const mockError = ref<any>(undefined)
const mockStatus = ref('success')
const execute = vi.fn()

const toastAdd = vi.fn()
mockNuxtImport('useToast', () => () => ({ add: toastAdd }))

// The component destructures { data, error, status, execute } from useAsyncData.
mockNuxtImport('useAsyncData', () => {
  return () => ({ data: mockRoles, error: mockError, status: mockStatus, execute })
})

// Mock the generated hey-api client (`Users` class). Only the methods used by
// the component are provided.
const apiMocks = vi.hoisted(() => ({
  listRolesRolesGet: vi.fn().mockResolvedValue([]),
  createRoleRolesPost: vi.fn().mockResolvedValue({ id: 10 }),
  updateRoleRolesRoleIdPut: vi.fn().mockResolvedValue({ id: 1 }),
  deleteRoleRolesRoleIdDelete: vi.fn().mockResolvedValue(undefined),
  // Utilisé pour construire l'association rôle -> utilisateurs.
  listUsersUsersGet: vi.fn().mockResolvedValue({
    items: [
      { email: 'alice@ina.fr', roles: [{ id: 1, name: 'admin-role' }] },
      { email: 'bob@ina.fr', roles: [] },
    ],
    total: 2,
    page: 0,
  }),
}))

vi.mock('~/api/generate/sdk.gen', async (importOriginal) => {
  const original: any = await importOriginal()
  return {
    ...original,
    Users: {
      listRolesRolesGet: apiMocks.listRolesRolesGet,
      createRoleRolesPost: apiMocks.createRoleRolesPost,
      updateRoleRolesRoleIdPut: apiMocks.updateRoleRolesRoleIdPut,
      deleteRoleRolesRoleIdDelete: apiMocks.deleteRoleRolesRoleIdDelete,
      listUsersUsersGet: apiMocks.listUsersUsersGet,
    },
  }
})

const mountComponent = () =>
  mountSuspended(RoleAdministration, {
    global: { plugins: [i18n], stubs: { teleport: true } },
  })

describe('role-administration.vue', () => {
  let wrapper: VueWrapper

  beforeEach(async () => {
    mockError.value = undefined
    mockStatus.value = 'success'
    mockRoles.value = [
      { id: 1, name: 'admin-role', description: 'Administrator', created_at: null, updated_at: null },
      { id: 2, name: 'viewer-role', description: null, created_at: null, updated_at: null },
    ]
    toastAdd.mockClear()
    execute.mockClear()
    Object.values(apiMocks).forEach((m) => m.mockClear())
    wrapper = await mountComponent()
  })

  it('mounts and shows the page title', () => {
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.text()).toContain('admin.roles.title')
  })

  it('passes the loaded roles to the DataTable', () => {
    const table = wrapper.findComponent(DataTable)
    expect(table.exists()).toBe(true)
    expect(table.props('value')).toHaveLength(2)
  })

  it('lists the users that have each role (client-side join)', async () => {
    await flushPromises()
    // alice a le rôle "admin-role", bob n'a aucun rôle.
    expect(wrapper.vm.usersByRole['admin-role']).toEqual(['alice@ina.fr'])
    expect(wrapper.vm.usersByRole['viewer-role']).toBeUndefined()
    expect(wrapper.text()).toContain('alice@ina.fr')
  })

  it('no longer renders task / namespace related columns', () => {
    // Colonnes liées aux tâches supprimées lors du refactor (headers = clés i18n).
    expect(wrapper.text()).not.toContain('admin.roles.columns.namespace')
    expect(wrapper.text()).not.toContain('admin.roles.columns.task')
    expect(wrapper.text()).not.toContain('admin.roles.columns.taskId')
  })

  it('shows an inline error message when loading fails', async () => {
    mockStatus.value = 'error'
    mockError.value = { message: 'boom' }
    wrapper = await mountComponent()
    expect(wrapper.findComponent(Message).exists()).toBe(true)
  })

  it('creates a role via Users.createRoleRolesPost', async () => {
    wrapper.vm.openCreateRoleDialog()
    await wrapper.vm.$nextTick()
    wrapper.vm.roleForm.name = 'editor'
    wrapper.vm.roleForm.description = 'Can edit'

    await wrapper.vm.saveRole()
    await flushPromises()

    expect(apiMocks.createRoleRolesPost).toHaveBeenCalledWith({
      body: { name: 'editor', description: 'Can edit' },
    })
    expect(apiMocks.updateRoleRolesRoleIdPut).not.toHaveBeenCalled()
    expect(execute).toHaveBeenCalled() // liste rechargée après création
    expect(wrapper.vm.roleDialogVisible).toBe(false)
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' }),
    )
  })

  it('updates an existing role via Users.updateRoleRolesRoleIdPut', async () => {
    wrapper.vm.openEditRoleDialog({ id: 7, name: 'viewer', description: 'ro' })
    await wrapper.vm.$nextTick()
    wrapper.vm.roleForm.name = 'viewer-2'

    await wrapper.vm.saveRole()
    await flushPromises()

    expect(apiMocks.updateRoleRolesRoleIdPut).toHaveBeenCalledWith({
      path: { role_id: 7 },
      body: { name: 'viewer-2', description: 'ro' },
    })
    expect(apiMocks.createRoleRolesPost).not.toHaveBeenCalled()
  })

  it('deletes a role via Users.deleteRoleRolesRoleIdDelete', async () => {
    wrapper.vm.openDeleteRoleDialog({ id: 3, name: 'temp' })
    await wrapper.vm.$nextTick()

    await wrapper.vm.deleteRole()
    await flushPromises()

    expect(apiMocks.deleteRoleRolesRoleIdDelete).toHaveBeenCalledWith({
      path: { role_id: 3 },
    })
    expect(wrapper.vm.deleteRoleDialogVisible).toBe(false)
  })

  it('does not call the delete endpoint when the role has no id', async () => {
    wrapper.vm.openDeleteRoleDialog({ id: null, name: 'invalid' })
    await wrapper.vm.deleteRole()
    await flushPromises()
    expect(apiMocks.deleteRoleRolesRoleIdDelete).not.toHaveBeenCalled()
  })

  it('shows an error toast when saving a role fails', async () => {
    apiMocks.createRoleRolesPost.mockRejectedValueOnce(new Error('nope'))
    wrapper.vm.openCreateRoleDialog()
    wrapper.vm.roleForm.name = 'x'

    await wrapper.vm.saveRole()
    await flushPromises()

    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error' }),
    )
  })

  // IAGC-993: `role.description` is an i18n translation key resolved by the
  // front-end, never raw display text.
  it('falls back to the role name when the description has no matching translation', () => {
    // The shared `i18n` instance has no messages loaded, so 'Administrator'
    // never resolves — the raw value must not leak to the user.
    expect(wrapper.text()).toContain('admin-role')
    expect(wrapper.text()).not.toContain('Administrator')
  })

  it('renders the translated text when the description key exists in the catalog', async () => {
    const i18nWithCatalog = createI18n({
      legacy: false,
      locale: 'fr',
      messages: {
        fr: {
          roles: {
            project: { admin: { description: 'Permet administrer les projets' } },
          },
        },
      },
    })
    mockRoles.value = [
      {
        id: 1,
        name: 'admin-role',
        description: 'roles.project.admin.description',
        created_at: null,
        updated_at: null,
      },
    ]

    const translatedWrapper = await mountSuspended(RoleAdministration, {
      global: { plugins: [i18nWithCatalog], stubs: { teleport: true } },
    })

    expect(translatedWrapper.text()).toContain('Permet administrer les projets')
    expect(translatedWrapper.text()).not.toContain('roles.project.admin.description')
  })
})
