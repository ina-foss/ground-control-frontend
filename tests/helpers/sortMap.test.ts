import { describe, it, expect } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useSortMap, DEFAULT_PROJECT_SORT } from '../../app/helpers/sortMap'

mockNuxtImport('useI18n', () => {
  return () => ({ t: (key: string) => key })
})

describe('useSortMap', () => {
  it('exposes exactly the 4 sort options in order', () => {
    const options = useSortMap()
    expect(options).toHaveLength(4)
    expect(options.map(o => o.value)).toEqual(['recent', 'oldest', 'name_asc', 'name_desc'])
  })

  it('maps each option to the backend sort_order enum', () => {
    const byValue = Object.fromEntries(useSortMap().map(o => [o.value, o]))
    expect(byValue.recent.sort_order).toBe('newest_first')
    expect(byValue.oldest.sort_order).toBe('oldest_first')
    expect(byValue.name_asc.sort_order).toBe('title_asc')
    expect(byValue.name_desc.sort_order).toBe('title_desc')
  })

  it('uses i18n keys for the labels', () => {
    const byValue = Object.fromEntries(useSortMap().map(o => [o.value, o]))
    expect(byValue.recent.label).toBe('project.sort.recent')
    expect(byValue.name_asc.label).toBe('project.sort.nameAsc')
  })

  it('defaults to the most recent sort', () => {
    expect(DEFAULT_PROJECT_SORT).toBe('recent')
  })
})
