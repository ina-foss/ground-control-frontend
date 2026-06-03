import { vi, it, expect, beforeAll, describe } from "vitest"
import { mount } from '@vue/test-utils'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import Auth from '@/pages/auth.vue'

vi.mock('@/composables/useService', () => ({
  useService: () => ({
    $auth: {
      signInCallback: vi.fn()
    }
  })
}))

const { navigateTo } = vi.hoisted(() => ({ navigateTo: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateTo)

describe('Auth.vue', () => {
  let wrapper: ReturnType<typeof mount>

  beforeAll(() => {
    wrapper = mount(Auth)
  })

  it('show loading message', async () => {
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Loading authentication...')
  })
})
