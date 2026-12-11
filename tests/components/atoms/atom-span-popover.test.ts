import {expect, describe, it, vi, beforeEach, afterEach }  from 'vitest'
import AtomSpanPopover  from '~/components/atoms/transcriptionSpan/AtomSpanPopover.vue'
import { mountSuspended, mockNuxtImport } from "@nuxt/test-utils/runtime";
import type { VueWrapper } from '@vue/test-utils';
import { Popover } from 'primevue'
import { ref, computed, nextTick } from 'vue';
import { resolveSpanTypeTag } from '~/utils/span'

// Word nodes of the main span (id 1), the enclosed span (id 2) is drawn on the first one only
// (see isSpanContainingSpans: a `bg<id>` present in some but not all nodes means enclosed)
const enclosingNode = document.createElement('div')
enclosingNode.appendChild(document.createElement('bg1'))
enclosingNode.appendChild(document.createElement('bg2'))
const otherNode = document.createElement('div')
otherNode.appendChild(document.createElement('bg1'))

const mockedSpan = {
  id: 1,
  label: 'span 1',
  tcin: '0',
  tcout: '1',
  nodes: [enclosingNode, otherNode],
  plugins: [[
    { id: 10, tag_label: 'PER', label: 'Personne' },
    { id: 11, label: 'Lieu' },
    { id: 12, ext_id: 'ext-12', label: 'Date' }
  ]]
}

const mockedEnclosedSpan = {
  id: 2,
  label: 'span 2',
  tcin: '0.2',
  tcout: '0.4',
  nodes: [enclosingNode],
  plugins: [[
    { id: 7, tag_label: 'EVE', label: 'Evenement' },
    { if: 8, ext_id: 'ext-8', label: 'Organisation' }
  ]]
}

const mainPluginIndex = ref(0)
const createSpanColorPalette = vi.fn(() => '#ff0000')
// span sent by the anchor click
let shownSpan = mockedSpan

// mock the getSpanTypeDetails function
const getSpanTypeDetails = vi.fn((span) =>
  (span?.plugins?.[mainPluginIndex.value] ?? []).map(type => ({
    type,
    typeLabel: type.label,
    tagLabel: resolveSpanTypeTag(type.label, type.tag_label),
    color: createSpanColorPalette()
  }))
)

mockNuxtImport('useSpanService', () => {
  return ()=>{
    // spanArray is indexed by span id
    const spanArray = ref([{ id: 0, label: 'None', plugins: [] }, mockedSpan, mockedEnclosedSpan])
    return {
      createSpanColorPalette,
      mainPluginIndex,
      mainPluginId: ref(1),
      spanArray,
      spanOnlyArray: computed(() => spanArray.value.slice(1)),
      extractTextFromSpanNodes: vi.fn(() => 'span text'),
      getSpanTypeDetails
    }
  }
})

async function mountPopover(props = {}) {
  const wrapper = await mountSuspended(AtomSpanPopover,{
    attachTo: document.body,
    props
  })

  // Popover.show() reads event.currentTarget, which is only set while the event is dispatched
  const anchor = document.createElement('button')
  document.body.appendChild(anchor)
  anchor.addEventListener('click', (event) => {
    if(wrapper.findComponent(Popover).vm.visible){
      wrapper.vm.hideSpanPopover(new CustomEvent('hideSpanPopover',{detail:{event}}))
    }
    else {
      wrapper.vm.showSpanPopover(new CustomEvent('showSpanPopover', { detail: { event, span: shownSpan } }))
    }
  })

  return { wrapper, anchor }
}

describe('AtomSpanPopover in simpleDisplay',()=>{
  let wrapper : VueWrapper
  let anchor : HTMLButtonElement

  beforeEach(async()=>{
    ({ wrapper, anchor } = await mountPopover())
  })

  afterEach(()=>{
    wrapper.unmount()
    anchor.remove()
    mainPluginIndex.value = 0
    shownSpan = mockedSpan
  })

  it('should render and display the popover when showSpanPopover is called',async ()=>{
    expect(wrapper.exists()).toBeTruthy()
    expect(document.body.querySelector('.span-types-popover')).toBeNull()

    // show the popover using anchor
    anchor.dispatchEvent(new MouseEvent('click'))
    await nextTick()

    expect(wrapper.findComponent(Popover).vm.visible).toBe(true)

    const popover = document.body.querySelector('.span-types-popover')
    expect(popover).not.toBeNull()
    // display the right header
    expect(popover?.textContent).toContain('Type du span')
    // use the tag_label
    expect(popover?.textContent).toContain('PER')
    expect(popover?.textContent).toContain('Personne')
    expect(popover?.textContent).toContain('Lieu')
    // enclosed spans are not displayed
    expect(popover?.textContent).not.toContain('span 2')
    expect(popover?.textContent).not.toContain('Evenement')
  })

  it('should hide whenever the hide function is triggered', async ()=>{

    let popover = document.body.querySelector('.span-types-popover')
    expect(popover).toBeNull()
    expect(wrapper.findComponent(Popover).vm.visible).toBe(false)
    anchor.dispatchEvent(new MouseEvent('click'))
    await nextTick()

    popover = document.body.querySelector('.span-types-popover')
    expect(popover).not.toBeNull()
    expect(wrapper.findComponent(Popover).vm.visible).toBe(true)

    anchor.dispatchEvent(new MouseEvent('click'))
    await nextTick()

    popover = document.body.querySelector('.span-types-popover')
    expect(wrapper.findComponent(Popover).vm.visible).toBeFalsy()
  })

  it('should not show the popover without a mouse event', async ()=>{
    wrapper.vm.showSpanPopover(new CustomEvent('showSpanPopover', { detail: { span: mockedSpan } }))
    await nextTick()

    expect(wrapper.findComponent(Popover).vm.visible).toBe(false)
    expect(document.body.querySelector('.span-types-popover')).toBeNull()
  })

  it('should display the color of each span type', async ()=>{
    createSpanColorPalette.mockReturnValueOnce('#00ff00')

    anchor.dispatchEvent(new MouseEvent('click'))
    await nextTick()

    const colors = document.body.querySelectorAll<HTMLElement>('.span-types-popover .h-4.w-4')
    expect(colors[0].style.backgroundColor).toBe('#00ff00')
    expect(colors[1].style.backgroundColor).toBe('#ff0000')
  })

} )

describe('AtomSpanPopover in full display', ()=>{
  let wrapper : VueWrapper
  let anchor : HTMLButtonElement

  beforeEach(async()=>{
    ({ wrapper, anchor } = await mountPopover({ simpleDisplay: false }))
  })

  afterEach(()=>{
    wrapper.unmount()
    anchor.remove()
    mainPluginIndex.value = 0
    shownSpan = mockedSpan
  })

  it('should display the main span and its enclosed spans',async ()=>{
    anchor.dispatchEvent(new MouseEvent('click'))
    await nextTick()

    expect(wrapper.findComponent(Popover).vm.visible).toBe(true)

    const popover = document.body.querySelector('.span-types-popover')
    expect(popover).not.toBeNull()
    // header is the main span text instead of the generic title
    expect(popover?.textContent).not.toContain('Type du span')
    expect(popover?.textContent).toContain('span text')
    // main span values
    expect(popover?.textContent).toContain('PER')
    expect(popover?.textContent).toContain('Personne')
    // enclosed span label and values
    expect(popover?.textContent).toContain('span 2')
    expect(popover?.textContent).toContain('EVE')
    expect(popover?.textContent).toContain('Evenement')
    // Should display the computed tag label when it is not given in the config
    expect(popover?.textContent).toContain('ORG - Organisation')
  })

  it('should display the enclosing span as main span when opened on an enclosed span', async ()=>{
    shownSpan = mockedEnclosedSpan

    anchor.dispatchEvent(new MouseEvent('click'))
    await nextTick()

    const popover = document.body.querySelector('.span-types-popover')
    expect(wrapper.vm.mainSpan).toEqual(mockedSpan)
    expect(popover?.textContent).toContain('span text')
    expect(popover?.textContent).toContain('Personne')
    expect(popover?.textContent).toContain('span 2')
    expect(popover?.textContent).toContain('Evenement')
  })

  it('should display no values when spans have none for the main plugin', async ()=>{
    mainPluginIndex.value = 1

    anchor.dispatchEvent(new MouseEvent('click'))
    await nextTick()

    const popover = document.body.querySelector('.span-types-popover')
    expect(popover?.textContent).toContain('span 2')
    expect(popover?.textContent).not.toContain('Personne')
    expect(popover?.textContent).not.toContain('Evenement')
  })

})
