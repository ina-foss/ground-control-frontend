import { expect, describe, it, vi, beforeEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createI18n } from 'vue-i18n'
import { Permission } from '~/api/generate'
import UserRoleManagement from '~/components/molecules/admin/permission/user-role-management/user-role-management.vue'

const i18n = createI18n({ legacy: false, locale: 'fr' })

const ADMIN_PERMISSION = Permission.GROUND_CONTROL_PROJECT_ADMIN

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

const availableRoles = [
  { id: 1, name: 'editor' },
  { id: 2, name: 'viewer' },
  { id: 3, name: ADMIN_PERMISSION },
]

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
    expect(wrapper.vm.isAdmin).toBe(false)
  })

  it('flags admin when the user already has every available role', async () => {
    wrapper = await mountComponent({
      ...baseUser,
      roles: [...availableRoles],
    })
    expect(wrapper.vm.isAdmin).toBe(true)
  })

  it('adds every available role when the admin toggle is enabled', async () => {
    wrapper.vm.isAdmin = true
    wrapper.vm.handleAdmin()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.selectedRoles).toHaveLength(availableRoles.length)
    expect(
      availableRoles.every((available) =>
        wrapper.vm.selectedRoles.some((r: any) => r.name === available.name),
      ),
    ).toBe(true)
  })

  it('removes every role when the admin toggle is disabled', async () => {
    wrapper = await mountComponent({
      ...baseUser,
      roles: [...availableRoles],
    })
    wrapper.vm.isAdmin = false
    wrapper.vm.handleAdmin()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.selectedRoles).toHaveLength(0)
  })

  it('keeps the admin toggle in sync when all roles are selected manually', async () => {
    wrapper.vm.selectedRoles = [...availableRoles]
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isAdmin).toBe(true)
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
