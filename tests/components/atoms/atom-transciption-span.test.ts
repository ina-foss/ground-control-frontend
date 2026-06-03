import {expect, describe, it, vi, beforeEach }  from 'vitest'
import AtomTranscriptionSpan  from '@/components/atoms/AtomTranscriptionSpan.vue'
import { mockNuxtImport,mountSuspended } from "@nuxt/test-utils/runtime";
import { mockedTransciptionsWithoutTopics } from '../../mock'
import useSpanService  from '~/composables/useSpanService'
import type { VueWrapper } from '@vue/test-utils';
import {Tag, Button} from 'primevue'
import { ref, reactive } from 'vue';

vi.mock('~/composables/useSpanService', () => ({
  default: () => ({
    dragData: reactive({
      pin_position: undefined,
      spanid: undefined
    }),
    spanArray: ref([
      { id: 0, plugins: [], label: "None" },
      { id: 1, plugins: [], nodes: [], label: "span 1" }
    ]),
    segmentForm: ref({
      open: vi.fn()
    }
    )
  })
}))

describe('Atom Transcription Span in evaluated mode',()=> {

  let wrapper : VueWrapper

  beforeEach(async()=>{

    wrapper = await mountSuspended(AtomTranscriptionSpan,{
      attachTo: document.body,
      props:{
        local: mockedTransciptionsWithoutTopics[0],
        isEvaluatedSpan: true
      },
    })

  })

  it('should mount the component',async ()=>{
    expect(wrapper.exists()).toBeTruthy()
    expect(wrapper.text()).toContain('Il est 20h')
  })

  it('should open the segment form', async() => {
    const button = wrapper.findAllComponents(Button)[0]

    const openMock = vi.spyOn(wrapper.vm.segmentForm,'open')

    await button.trigger('click')

    expect(openMock).toHaveBeenCalledWith({span: expect.objectContaining( {id: 2, nodes : expect.any(Array), tcin: wrapper.vm.firstTcin, tcout: wrapper.vm.lastTcout}), event: expect.any(MouseEvent) })


  })

})


describe('Atom Transcription Span in regular mode ',()=> {

  let wrapper : VueWrapper

  beforeEach(async()=>{

    wrapper = await mountSuspended(AtomTranscriptionSpan,{
      attachTo: document.body,
      props:{
        local: mockedTransciptionsWithoutTopics[0]
      },
    })

  })


  it('should mount the component',async ()=>{
    expect(wrapper.exists()).toBeTruthy()
    expect(wrapper.text()).toContain('Il est 20h')
  })

  it('should trigger the event when clicking word and tag',async()=>{
    const tag = wrapper.findComponent(Tag)
    expect(wrapper.emitted('handleWordClick')).toBeFalsy()
    await tag.trigger('click')
    expect(wrapper.emitted('handleWordClick')).toBeTruthy()
    expect(wrapper.emitted('handleWordClick')[0][0])?.toEqual({tcin: mockedTransciptionsWithoutTopics[0].tcin, tcout: mockedTransciptionsWithoutTopics[0].tcout, event: expect.anything() })

    const word = wrapper.findAll('div').at(100)

    await word.trigger('click')

    expect(wrapper.emitted('handleWordClick')[1][0])?.toEqual({tcin: Number(word.element.getAttribute('tcin')), tcout: Number(word.element.getAttribute('tcout')), event: expect.anything() })


  })

  it('should extend the selection to the right ',async ()=>{
    const { dragData } = wrapper.vm
    const word = wrapper.findAll('div').at(100)
    word?.element.appendChild(document.createElement('bg1'))
    wrapper.vm.spanArray[1].nodes[0] = word?.element
    const dataTransfer = new DataTransfer()
    dataTransfer.setData('pin_position', 'right')
    dataTransfer.setData('spanid', '1')
    dragData.pin_position = 'right'
    dragData.spanid = 1
    const target = wrapper.findAll('div').at(104)
    await target.trigger('dragover',{
      dataTransfer: dataTransfer
    })

    expect(wrapper.findAll('.dragged_outer').length).toBe(4)

    await target.trigger('dragleave',{
      dataTransfer: dataTransfer
    })


    expect(wrapper.findAll('.dragged_outer').length).toBe(0)
  })

  it('should extend the selection to the left ',async ()=>{
    const { dragData } = wrapper.vm
    const word = wrapper.findAll('div').at(100)
    word?.element.appendChild(document.createElement('bg1'))
    wrapper.vm.spanArray[1].nodes[0] = word?.element
    const dataTransfer = new DataTransfer()
    dragData.pin_position = 'left'
    dragData.spanid = 1
    const target = wrapper.findAll('div').at(96)
    await target.trigger('dragover',{
      dataTransfer: dataTransfer
    })

    expect(wrapper.findAll('.dragged_outer').length).toBe(4)

    await target.trigger('dragleave',{
      dataTransfer: dataTransfer
    })


    expect(wrapper.findAll('.dragged_outer').length).toBe(0)
  })

  it('should decrease the selection to the left ',async ()=>{
    const { dragData } = wrapper.vm
    const word1 = wrapper.findAll('div').at(100)
    word1?.element.appendChild(document.createElement('bg1'))
    const word2 = wrapper.findAll('div').at(101)
    word2?.element.appendChild(document.createElement('bg1'))
    const word3 = wrapper.findAll('div').at(102)
    word3?.element.appendChild(document.createElement('bg1'))
    wrapper.vm.spanArray[1].nodes = [word1?.element,word2?.element,word3?.element]
    const dataTransfer = new DataTransfer()
    dragData.pin_position = 'left'
    dragData.spanid = 1
    const target = wrapper.findAll('div').at(101)
    await target.trigger('dragover',{
      dataTransfer: dataTransfer
    })

    expect(wrapper.findAll('.dragged_inner').length).toBe(2)

    await target.trigger('dragleave',{
      dataTransfer: dataTransfer
    })


    expect(wrapper.findAll('.dragged_inner').length).toBe(0)
  })

  it('should decrease the selection to the right ',async ()=>{
    const { dragData } = wrapper.vm
    const word1 = wrapper.findAll('div').at(100)
    word1?.element.appendChild(document.createElement('bg1'))
    const word2 = wrapper.findAll('div').at(101)
    word2?.element.appendChild(document.createElement('bg1'))
    const word3 = wrapper.findAll('div').at(102)
    word3?.element.appendChild(document.createElement('bg1'))
    wrapper.vm.spanArray[1].nodes = [word1?.element,word2?.element,word3?.element]
    const dataTransfer = new DataTransfer()
    dragData.pin_position = 'right'
    dragData.spanid = 1
    const target = wrapper.findAll('div').at(100)
    await target.trigger('dragover',{
      dataTransfer: dataTransfer
    })

    expect(wrapper.findAll('.dragged_inner').length).toBe(3)

    await target.trigger('dragleave',{
      dataTransfer: dataTransfer
    })


    expect(wrapper.findAll('.dragged_inner').length).toBe(0)
  })

})

