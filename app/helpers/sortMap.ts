import {useI18n} from "#imports";

export type ProjectSortValue = 'recent' | 'oldest' | 'name_asc' | 'name_desc'

// Enum accepted by the backend `sort_order` query param on /projects/summary.
// The value encodes both the field and the direction.
export type ProjectSortOrder = 'newest_first' | 'oldest_first' | 'title_asc' | 'title_desc'

export interface ProjectSortOption {
  value: ProjectSortValue
  label: string
  sort_order: ProjectSortOrder
}

export const DEFAULT_PROJECT_SORT: ProjectSortValue = 'recent'

export const useSortMap = (): ProjectSortOption[] => {
  const { t } = useI18n()
  return [
    { value: "recent", label: t('project.sort.recent'), sort_order: "newest_first" },
    { value: "oldest", label: t('project.sort.oldest'), sort_order: "oldest_first" },
    { value: "name_asc", label: t('project.sort.nameAsc'), sort_order: "title_asc" },
    { value: "name_desc", label: t('project.sort.nameDesc'), sort_order: "title_desc" },
  ]
}
