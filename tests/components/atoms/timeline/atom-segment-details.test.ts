import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import { createI18n } from 'vue-i18n'
import AtomSegmentDetails from '~/components/atoms/timeline/AtomSegmentDetails.vue'
import type { SegmentDetails } from '~/utils/vis-timeline/timeline-ui'

const i18n = createI18n({ legacy: false, locale: 'fr' })

const segment: SegmentDetails = {
  id: '1',
  title: 'JT FR3',
  row: 'LXC03021471',
  category: 'Notices',
  color: 'red',
  startMs: 61_000,
  endMs: 125_500,
  durationMs: 64_500,
  annotable: true,
}

const mountDetails = (props: { segment: SegmentDetails | null }) => mount(AtomSegmentDetails, {
  props,
  global: { plugins: [PrimeVue, i18n], components: { Button, Tag } },
})

describe('AtomSegmentDetails', () => {
  it('shows the empty state without selection', () => {
    const wrapper = mountDetails({ segment: null })
    expect(wrapper.find('[data-test="segment-details-empty"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="segment-details"]').exists()).toBe(false)
  })

  it('shows the selected segment timecodes', () => {
    const wrapper = mountDetails({ segment })
    expect(wrapper.text()).toContain('JT FR3')
    expect(wrapper.text()).toContain('LXC03021471')
    expect(wrapper.find('[data-test="segment-details-category"]').text()).toContain('Notices')
    expect(wrapper.find('[data-test="segment-details-start"]').text()).toBe('00:01:01.000')
    expect(wrapper.find('[data-test="segment-details-end"]').text()).toBe('00:02:05.500')
    expect(wrapper.find('[data-test="segment-details-duration"]').text()).toBe('00:01:04.500')
  })

  it('hides the row when it is the category itself (static plugin row)', () => {
    const wrapper = mountDetails({ segment: { ...segment, row: 'Notices' } })
    expect(wrapper.text().match(/Notices/g)).toHaveLength(1)
  })

  it.each(['play', 'edit'])('emits %s with the segment', async (action) => {
    const wrapper = mountDetails({ segment })
    await wrapper.find(`[data-test="segment-details-${action}"]`).trigger('click')
    expect(wrapper.emitted(action)).toEqual([[segment]])
  })
})
