import { z } from 'zod'
import { storeToRefs } from 'pinia'
import { useSortMap, DEFAULT_PROJECT_SORT, type ProjectSortValue } from '~/helpers/sortMap'

const SortSchema = z.object({
  value: z.enum(['recent', 'oldest', 'name_asc', 'name_desc']),
}).strict()

/**
 * Sort preference for the projects list, persisted per user.
 *
 * The choice is stored in localStorage under a key namespaced by the user email so
 * that it survives refresh / navigation / logout-login and never interferes between
 * users (clearUserSession does not clear localStorage).
 */
export function useProjectSort() {
  const sortOptions = useSortMap()
  const { userEmail } = storeToRefs(useAuth())
  const storageKey = `projects-sort:${userEmail.value || 'anonymous'}`

  const pm = usePersistence(storageKey, { value: DEFAULT_PROJECT_SORT }, SortSchema)

  const selectedSort = ref<ProjectSortValue>(pm.get()?.items?.value ?? DEFAULT_PROJECT_SORT)
  watch(selectedSort, (value) => pm.save({ value }))

  const currentSort = computed(() =>
    sortOptions.find(option => option.value === selectedSort.value) ?? sortOptions[0])

  return { sortOptions, selectedSort, currentSort }
}
