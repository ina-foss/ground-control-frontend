import { describe, it, expect } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { DataSet } from 'vis-data'
import TimelinePlugin from '../../app/utils/vis-timeline/timeline-plugin'
import { DisplayZone, TypePlugin } from '../../app/api/generate'

const plugins = [
  { name: 'topics', type: TypePlugin.TIMELINEROW, data_property: 'topics', display_config: { label: 'Topics', order: 1, style: 'background-color: red' }, display_zone: DisplayZone.TIMELINE_GROUP },
  { name: 'notices', type: TypePlugin.TIMELINEROW, data_property: 'notices', display_config: { label: 'Notices', autobind: true, style: 'background-color: blue' }, display_zone: DisplayZone.TIMELINE_GROUP  },
]

mockNuxtImport('usePluginStore', () => () => ({ getPluginList: plugins }))

describe('TimelinePlugin plugin style', () => {
  const segments = [
    { id: '1', group: 'topics', start: 0, end: 10 },
    { id: '2', group: 'GR00001318799', start: 0, end: 10 },
  ] as unknown as Segment[]

  it('keeps the style off the groups, vis-timeline would paint the row label with it', () => {
    const groups = new TimelinePlugin().configureTimelineGroupFromPlugin(segments)
    expect(groups.map(g => g.id)).toEqual(['topics', 'GR00001318799'])
    groups.forEach(group => expect(group.style).toBeUndefined())
  })

  it('applies the plugin style to the segments', () => {
    const timelinePlugin = new TimelinePlugin()
    timelinePlugin.configureTimelineGroupFromPlugin(segments)
    const items = timelinePlugin.applyPluginRulesToItems(new DataSet(segments))
    expect(items.get('1')?.style).toBe('background-color: red')
    expect(items.get('2')?.style).toBe('background-color: blue')
  })
})
