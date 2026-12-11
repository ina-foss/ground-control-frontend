import { describe, it, expect, beforeEach, vi } from 'vitest'
import { DataSet } from 'vis-data'
import { EventEmitter } from 'events'
import { useTimelineOverview } from '../../app/composables/useTimelineOverview'
import type TimelineManager from '../../app/utils/vis-timeline/timeline-manager'

function fakeManager() {
  const manager = Object.assign(new EventEmitter(), {
    timeline: { setSelection: vi.fn() },
    groups: new DataSet<GroupSegment>([
      { id: 'topics', content: 'Topics', label: 'Sport' },
      { id: 'GR01', content: 'GR01', label: 'GR01'},
    ] as GroupSegment[]),
    items: new DataSet<Segment>([
      { id: '1', group: 'topics', start: 0, end: 10, content: 'test' },
      { id: '2', group: 'topics', start: 10, end: 20 },
      { id: '3', group: 'GR01', start: 0, end: 5 },
    ] as Segment[]),
    plugins: {
      plugins: [{ name: 'topics', data_property: 'topics', display_config: { label: 'Topics' } }],
      getPluginFromGroupId: () => undefined,
      isThisGroupAnnotable: () => false,
    },
  })
  return manager as unknown as TimelineManager
}

describe('useTimelineOverview', () => {
  let manager: TimelineManager
  let overview: ReturnType<typeof useTimelineOverview>

  beforeEach(() => {
    manager = fakeManager()
    overview = useTimelineOverview()
    overview.bind(manager)
  })

  it('is ready with the counters and rows once bound', () => {
    expect(overview.ready.value).toBe(true)
    expect(overview.stats).toEqual({ rows: 2, segments: 3 })
    expect(overview.rows.value).toEqual([
      { id: 'topics', label: 'Topics', visible: true },
      { id: 'GR01', label: 'GR01', visible: true },
    ])
    expect(overview.visibleRowIds.value).toEqual(['topics', 'GR01'])
  })

  it('hides unselected rows in the groups dataset and counts only what is displayed', () => {
    overview.visibleRowIds.value = ['GR01']
    expect(manager.groups.get('topics')?.visible).toBe(false)
    expect(manager.groups.get('GR01')?.visible).toBe(true)
    expect(overview.visibleRowIds.value).toEqual(['GR01'])
    expect(overview.stats).toEqual({ rows: 1, segments: 1 })
  })

  it('clears the selection when its row gets hidden', () => {
    manager.emit('select', { items: ['3'], event: new Event('click') })
    expect(overview.selectedSegment.value?.id).toBe('3')

    overview.visibleRowIds.value = ['topics']
    expect(overview.selectedSegment.value).toBeNull()
    expect(manager.timeline.setSelection).toHaveBeenCalledWith([])

    // showing the row again does not bring the selection back
    overview.visibleRowIds.value = ['topics', 'GR01']
    expect(overview.selectedSegment.value).toBeNull()
  })

  it('keeps the selection when another row gets hidden', () => {
    manager.emit('select', { items: ['1'], event: new Event('click') })
    overview.visibleRowIds.value = ['topics']
    expect(overview.selectedSegment.value?.id).toBe('1')
    expect(manager.timeline.setSelection).not.toHaveBeenCalled()
  })

  it('follows the selection and dataset changes', () => {
    manager.emit('select', { items: ['1'], event: new Event('click') })
    expect(overview.selectedSegment.value).toMatchObject({ id: '1', title: 'Sport', row: 'Topics' })

    manager.items.update({ id: '1', end: 30 })
    expect(overview.selectedSegment.value?.endMs).toBe(30)

    manager.items.remove('1')
    expect(overview.selectedSegment.value).toBeNull()
    expect(overview.stats.segments).toBe(2)
  })
})
