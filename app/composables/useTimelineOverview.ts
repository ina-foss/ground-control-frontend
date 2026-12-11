import type TimelineManager from '~/utils/vis-timeline/timeline-manager'
import {
  buildLegend,
  buildSegmentDetails,
  type LegendEntry,
  type SegmentDetails,
} from '~/utils/vis-timeline/timeline-ui'

export type TimelineRow = { id: string, label: string, visible: boolean }

/**
 * @brief Reactive view of the timeline for the surrounding UI
 * (toolbar counters and row filter, legend, selected segment panel).
 * vis-timeline datasets are not reactive: call `bind()` once the manager is ready,
 * the state is then refreshed on every dataset change and selection.
 * Row visibility lives in the groups dataset (`visible`), the single source of truth.
 */
export function useTimelineOverview() {
  const ready = ref(false)
  const stats = reactive({ rows: 0, segments: 0 })
  const legend = shallowRef<LegendEntry[]>([])
  const rows = shallowRef<TimelineRow[]>([])
  const selectedSegment = shallowRef<SegmentDetails | null>(null)

  let manager: TimelineManager | undefined
  let selectedId: string | number | undefined

  function refresh() {
    if (!manager) return
    rows.value = manager.groups.get().map(group => ({
      id: group.id,
      label: getGrouplabel(group.content) ?? String(group.id),
      visible: group.visible !== false,
    }))
    // counters describe what is displayed
    const visibleIds = new Set(rows.value.filter(row => row.visible).map(row => String(row.id)))
    stats.rows = visibleIds.size
    stats.segments = manager.items.get({ filter: item => visibleIds.has(item.group) }).length

    let segment = selectedId != undefined ? manager.items.get(selectedId) : null
    // a segment on a hidden row can't stay selected: nothing would show it on the timeline
    if (segment && !visibleIds.has(String(segment.group))) {
      clearSelection()
      segment = null
    }
    selectedSegment.value = segment
      ? { ...buildSegmentDetails(
          segment,
          manager.groups.get(segment.group),
          manager.plugins.getPluginFromGroupId(segment.group),
        ),
        annotable: manager.plugins.isThisGroupAnnotable(segment.group)
        }
      : null
  }

  function clearSelection() {
    selectedId = undefined
    manager?.timeline?.setSelection([])
  }

  function getGrouplabel(groupContent?: string | HTMLDivElement){
    if(typeof groupContent == 'string') return groupContent
    return groupContent?.querySelector('group-label')?.textContent
  }

  const visibleRowIds = computed<string[]>({
    get: () => rows.value.filter(row => row.visible).map(row => row.id),
    set: (ids) => {
      const visible = new Set(ids)
      manager?.groups.update(rows.value.map(row => ({ id: row.id, visible: visible.has(row.id) })))
    },
  })

  function bind(timelineManager: TimelineManager) {
    manager = timelineManager
    legend.value = buildLegend(timelineManager.plugins.plugins)
    timelineManager.items.on('*', refresh)
    timelineManager.groups.on('*', refresh)
    timelineManager.on('select', ({ items }) => {
      selectedId = items[0]
      refresh()
    })
    refresh()
    ready.value = true
  }

  return { ready, stats, legend, rows, visibleRowIds, selectedSegment, bind, refresh }
}
