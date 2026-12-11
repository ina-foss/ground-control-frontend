import { expect, describe, it, vi, beforeEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createI18n } from 'vue-i18n'
import UsersPage from '../../../app/pages/admin/users.vue'
import UserAdministration from '~/components/molecules/admin/permission/user-administration/user-administration.vue'

const i18n = createI18n({ legacy: false, locale: 'fr' })

// Fixtures for the mocked useAsyncData used by the embedded UserAdministration.
const mockUsers = ref<any[]>([])
const mockError = ref<any>(undefined)
const mockStatus = ref('success')

mockNuxtImport('useToast', () => () => ({ add: vi.fn() }))
mockNuxtImport('useAsyncData', () => {
  return () => ({ data: mockUsers, error: mockError, status: mockStatus, execute: vi.fn() })
})

vi.mock('~/api/generate/sdk.gen', async (importOriginal) => {
  const original: any = await importOriginal()
  return {
    ...original,
    Users: {
      listUsersUsersGet: vi.fn().mockResolvedValue({ items: [], total: 0, page: 0 }),
      listRolesRolesGet: vi.fn().mockResolvedValue([]),
      createUserUsersPost: vi.fn(),
      deleteUserUsersEmailDelete: vi.fn(),
    },
  }
})

describe('pages/admin/users.vue', () => {
  let wrapper: VueWrapper

  beforeEach(async () => {
    mockUsers.value = []
    mockError.value = undefined
    mockStatus.value = 'success'
    wrapper = await mountSuspended(UsersPage, {
      global: {
        plugins: [i18n],
        stubs: { teleport: true, UserRoleManagement: true },
      },
    })
  })

  it('mounts the users page', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('wraps the content in a scrollable container', () => {
    // Le <main> du layout est en overflow-hidden : la page gère son défilement.
    const scroll = wrapper.get('div.overflow-y-auto')
    expect(scroll.classes()).toEqual(
      expect.arrayContaining(['overflow-y-auto', 'h-0', 'min-h-full']),
    )
  })

  it('renders the UserAdministration component', () => {
    expect(wrapper.findComponent(UserAdministration).exists()).toBe(true)
  })
})
