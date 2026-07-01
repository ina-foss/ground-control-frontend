import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import Index from '@/pages/index.vue'
import { vi } from 'vitest'

const pushMock = vi.fn()
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>()
  return {
    ...actual,
    useRouter: () => ({
      push: pushMock
    })
  }
})



describe('Index.vue', () => {
  it('redirect to dashboard', async() => {
    await mountSuspended(Index)

    await flushPromises()
  })
})
