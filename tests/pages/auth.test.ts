import { vi, it, expect, beforeEach, afterEach, describe } from "vitest"
import { mount, type VueWrapper } from '@vue/test-utils'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { setActivePinia, createPinia } from 'pinia'
import Auth from '@/pages/auth.vue'

const signInCallback = vi.fn()
const getUser = vi.fn()
const signInRedirect = vi.fn()
const setupHeader = vi.fn()

vi.mock('@/composables/useService', () => ({
  useService: () => ({
    $auth: { signInCallback, getUser, signInRedirect },
    $application: { setupHeader }
  })
}))

const { navigateTo } = vi.hoisted(() => ({ navigateTo: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateTo)

const mountAuth = () => mount(Auth, {
  global: { mocks: { $t: (key: string) => key } }
})

describe('Auth.vue', () => {
  let wrapper: VueWrapper

  beforeEach(() => {
    setActivePinia(createPinia())
    signInCallback.mockReset()
    getUser.mockReset()
    signInRedirect.mockReset()
    setupHeader.mockReset()
    navigateTo.mockReset()
  })

  afterEach(() => wrapper?.unmount())

  it('show loading message', async () => {
    signInCallback.mockResolvedValue({ url_state: '/' })
    getUser.mockResolvedValue({ profile: {} })
    wrapper = mountAuth()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('home.auth')
  })

  it('loads the complete user and redirects to the original url_state on a successful callback', async () => {
    const completeUser = { profile: { email: 'user@example.com' } }
    signInCallback.mockResolvedValue({ url_state: '/dashboard' })
    getUser.mockResolvedValue(completeUser)

    wrapper = mountAuth()
    await vi.waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/dashboard'))

    expect(setupHeader).toHaveBeenCalled()
  })

  it('falls back to the existing user and redirects home when the callback fails but a valid session exists', async () => {
    const existingUser = { profile: { email: 'user@example.com' }, expired: false }
    signInCallback.mockRejectedValue(new Error('No matching state found in storage'))
    getUser.mockResolvedValue(existingUser)

    wrapper = mountAuth()
    await vi.waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/'))

    expect(setupHeader).toHaveBeenCalled()
    expect(signInRedirect).not.toHaveBeenCalled()
  })

  it('redirects to sign in when the callback fails and there is no valid session', async () => {
    signInCallback.mockRejectedValue(new Error('No matching state found in storage'))
    getUser.mockResolvedValue(null)

    wrapper = mountAuth()
    await vi.waitFor(() => expect(signInRedirect).toHaveBeenCalledWith('/'))
  })
})
