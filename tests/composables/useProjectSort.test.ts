import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { nextTick } from 'vue'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useProjectSort } from '../../app/composables/useProjectSort'
import { useAuth } from '../../app/stores/auth'

mockNuxtImport('useI18n', () => {
  return () => ({ t: (key: string) => key })
})

function login(email: string) {
  useAuth().setUpUserCredentials({ profile: { email } } as never)
}

describe('useProjectSort', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('defaults to "recent" when nothing is stored', () => {
    login('a@example.com')
    const { selectedSort } = useProjectSort()
    expect(selectedSort.value).toBe('recent')
  })

  it('persists the choice under a per-user localStorage key', async () => {
    login('a@example.com')
    const { selectedSort } = useProjectSort()

    selectedSort.value = 'name_asc'
    await nextTick()

    const raw = localStorage.getItem('projects-sort:a@example.com')
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw as string).items.value).toBe('name_asc')
  })

  it('restores the stored choice on re-initialisation', async () => {
    login('a@example.com')
    useProjectSort().selectedSort.value = 'name_desc'
    await nextTick()

    const restored = useProjectSort()
    expect(restored.selectedSort.value).toBe('name_desc')
    expect(restored.currentSort.value.sort_order).toBe('title_desc')
  })

  it('never lets one user\'s choice interfere with another', async () => {
    login('a@example.com')
    useProjectSort().selectedSort.value = 'oldest'
    await nextTick()

    login('b@example.com')
    const b = useProjectSort()
    expect(b.selectedSort.value).toBe('recent')

    expect(localStorage.getItem('projects-sort:a@example.com')).not.toBeNull()
    expect(localStorage.getItem('projects-sort:b@example.com')).toBeNull()
  })
})
