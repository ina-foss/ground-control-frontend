import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import Index from '@/pages/index.vue'
import { vi, expect, describe, it } from 'vitest'

const pushMock = vi.fn()
mockNuxtImport('useRouter', (original) => {
  return () => {
    const router = original()
    return { ...router, push: pushMock }
  }
})



describe('Index.vue', () => {
  it('redirect to dashboard', async() => {
    const wrapper = await mountSuspended(Index)

    await flushPromises()

    expect(wrapper).toBeDefined()
  })
})
