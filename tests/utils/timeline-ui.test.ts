// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest'
import {
  buildLegend,
  buildSegmentDetails,
  DEFAULT_SEGMENT_COLOR,
  extractBackgroundColor,
} from '../../app/utils/vis-timeline/timeline-ui'

const plugin = (overrides: Record<string, unknown> = {}, display_config: Record<string, unknown> = {}) => ({
  name: 'plugin',
  data_property: 'prop',
  display_config: { label: 'Label', ...display_config },
  ...overrides,
}) as unknown as PluginWithIdDto

describe('extractBackgroundColor', () => {
  it.each([
    ['background-color: red; color: white', 'red'],
    ['color: white;background: #B3DDF4', '#B3DDF4'],
    ['BACKGROUND-COLOR : rgb(0, 0, 0) ;', 'rgb(0, 0, 0)'],
  ])('reads the background of "%s"', (style, expected) => {
    expect(extractBackgroundColor(style)).toBe(expected)
  })

  it.each([undefined, null, '', 'color: red', 'border-background-color: red'])('returns undefined for %s', (style) => {
    expect(extractBackgroundColor(style)).toBeUndefined()
  })
})

describe('buildLegend', () => {
  it('orders entries like the timeline rows, unordered plugins last', () => {
    const legend = buildLegend([
      plugin({ data_property: 'c' }, { label: 'C' }),
      plugin({ data_property: 'b' }, { label: 'B', order: 2 }),
      plugin({ data_property: 'a' }, { label: 'A', order: 1 }),
    ])
    expect(legend.map(e => e.id)).toEqual(['a', 'b', 'c'])
  })

  it('uses the plugin style colour, or the default one', () => {
    const [styled, plain] = buildLegend([
      plugin({ data_property: 'a' }, { order: 1, style: 'background-color: red' }),
      plugin({ data_property: 'b' }, { order: 2 }),
    ])
    expect(styled?.color).toBe('red')
    expect(plain?.color).toBe(DEFAULT_SEGMENT_COLOR)
  })

  it('falls back on the plugin name when there is no label', () => {
    expect(buildLegend([plugin({ name: 'topics' }, { label: null })])[0]?.label).toBe('topics')
  })
})

describe('buildSegmentDetails', () => {
  const segment = { id: '1', group: 'row-1', start: new Date(1000), end: 4500, content: 'JT' } as unknown as Segment

  it('maps a vis-timeline item into the panel view model', () => {
    expect(buildSegmentDetails(segment, { content: 'Row 1', label: 'JT' } as GroupSegment, plugin({}, { style: 'background: blue' })))
      .toEqual({
        id: '1',
        title: 'JT',
        row: 'Row 1',
        category: 'Annotateur',
        summary: undefined,
        color: 'blue',
        is_verified: undefined,
        startMs: 1000,
        endMs: 4500,
        durationMs: 3500,
      })
  })

  it('prefers the segment own title, sub title, summary and verification', () => {
    const details = buildSegmentDetails(
      { ...segment, titre_propre: 'Journal de 20h', sub_title: 'Edition', summary: 'Résumé', is_verified: true } as unknown as Segment,
      { content: 'Row 1', label: 'JT' } as GroupSegment,
    )
    expect(details).toMatchObject({ title: 'Journal de 20h', row: 'Edition', summary: 'Résumé', is_verified: true })
  })

  it.each([
    [{ algo_name_: 'whisper' }, 'Algorithme'],
    [{ algo_name_: 'whisper', id_emission: 42 }, 'Algorithme'],
    [{ id_emission: 42 }, 'Vérité terrain'],
    [{}, 'Annotateur'],
  ])('derives the category from %o', (overrides, expected) => {
    expect(buildSegmentDetails({ ...segment, ...overrides } as unknown as Segment)?.category).toBe(expected)
  })

  it('falls back on the group id and empty values', () => {
    const details = buildSegmentDetails({ ...segment, content: undefined })
    expect(details).toMatchObject({ title: '', row: 'row-1', category: 'Annotateur', color: DEFAULT_SEGMENT_COLOR })
  })

  it('returns null for an item without boundaries', () => {
    expect(buildSegmentDetails({ ...segment, end: undefined } as unknown as Segment)).toBeNull()
  })
})
