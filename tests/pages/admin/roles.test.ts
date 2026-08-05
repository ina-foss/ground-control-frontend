import { expect, describe, it, vi, beforeEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createI18n } from 'vue-i18n'
import RolesPage from '../../../app/pages/admin/roles.vue'
import RoleAdministration from '~/components/molecules/admin/permission/role-administration/role-administration.vue'

const i18n = createI18n({ legacy: false, locale: 'fr' })

// Fixtures for the mocked useAsyncData used by the embedded RoleAdministration.
const mockRoles = ref<any[]>([])
const mockError = ref<any>(undefined)
const mockStatus = ref('success')

mockNuxtImport('useToast', () => () => ({ add: vi.fn() }))
mockNuxtImport('useAsyncData', () => {
  return () => ({ data: mockRoles, error: mockError, status: mockStatus, execute: vi.fn() })
})

vi.mock('~/api/generate/sdk.gen', async (importOriginal) => {
  const original: any = await importOriginal()
  return {
    ...original,
    Users: {
      listRolesRolesGet: vi.fn().mockResolvedValue([]),
      createRoleRolesPost: vi.fn(),
      updateRoleRolesRoleIdPut: vi.fn(),
      deleteRoleRolesRoleIdDelete: vi.fn(),
    },
  }
})

describe('pages/admin/roles.vue', () => {
  let wrapper: VueWrapper

  beforeEach(async () => {
    mockRoles.value = []
    mockError.value = undefined
    mockStatus.value = 'success'
    wrapper = await mountSuspended(RolesPage, {
      global: { plugins: [i18n], stubs: { teleport: true } },
    })
  })

  it('mounts the roles page', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('wraps the content in a scrollable container', () => {
    // Le <main> du layout est en overflow-hidden : la page gère son défilement.
    const scroll = wrapper.get('div.overflow-y-auto')
    expect(scroll.classes()).toEqual(
      expect.arrayContaining(['overflow-y-auto', 'h-0', 'min-h-full']),
    )
  })

  it('renders the RoleAdministration component', () => {
    expect(wrapper.findComponent(RoleAdministration).exists()).toBe(true)
  })
})
