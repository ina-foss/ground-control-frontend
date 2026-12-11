import {expect, describe, it }  from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended} from "@nuxt/test-utils/runtime";
import { Button, InputText} from 'primevue';
import MoleculeFormProject from '../../../app/components/molecules/MoleculeFormProject.vue';
import { flushPromises } from '@vue/test-utils';
import { createI18n } from 'vue-i18n'

const mockedProject = {title: "Project creation",
  description: "test",
  status: "draft",
  is_published: false,
  empty_annotations: true,
  allow_skip: true,
  control_weights: 10,
  pinned_at: null,
  created_by: "admin@localhost.com",
  id: 1,
  created_at: "2025-02-25T15:26:12.383995",
  updated_at: null,
  steps: [{ annotation_type: 'span' },{annotation_type:'segmentation'}]
}

const i18n = createI18n({
  legacy: false,
  locale: 'fr'
})

mockNuxtImport('useAuth',()=>{
  return () =>{
    return {userEmail : 'user'}
  }
})

const consoleMock = vi.spyOn(console,'error')


mockNuxtImport('useToast', () => {
  return () => ({
    add:vi.fn((message)=>console.error(message.detail)),
  });
});

const mockProjectFetch = vi.fn().mockResolvedValue({data: [mockedProject], refresh: vi.fn(), status: 'success', error: undefined})
mockNuxtImport('useAsyncData', () => {
  return ()=>{
    return mockProjectFetch()
  }
})


const mocks = vi.hoisted(()=>{
  return {
    projectFetch: vi.fn(),
    createStepStepPost: vi.fn().mockResolvedValue({id:3}),
    createProjectProjectPost: vi.fn(),
    updateProjectProjectProjectIdPut: vi.fn()

  }
})

vi.mock('~/api/generate/sdk.gen',async (importOrigial)=>{
  const original = await importOrigial()
  return {
    ...original,
    Step: {
      createStepStepPost: mocks.createStepStepPost,
    },
    Project:  {
      createProjectProjectPost: mocks.createProjectProjectPost,
      updateProjectProjectProjectIdPut: mocks.updateProjectProjectProjectIdPut,
    },
  }
})

const selectTypes = async (wrapper, types) => {
  for (const type of types) {
    const card = wrapper.findAll('.type-card').find(c => c.text().trim() === type)
    await card.trigger('click')
  }
}

const clickPanelButton = async (wrapper, panelSuffix, cls) => {
  await wrapper.find(`[id$="steppanel_${panelSuffix}"] .${cls}`).trigger('click')
  await wrapper.vm.$nextTick()
}

describe('Molecule Form Project for new Project', ()=> {
  let wrapper: VueWrapper

  beforeEach(async () => {
    consoleMock.mockClear()
    mocks.createStepStepPost.mockClear()
    mocks.createProjectProjectPost.mockClear()
    mocks.updateProjectProjectProjectIdPut.mockClear()

    wrapper = await mountSuspended(MoleculeFormProject, {
      global: {
        plugins: [i18n],
        stubs: {
          teleport: true
        }
      },
      props: {
        dialogVisible: true
      }
    })
  })

  it('should mount itself', () => {
    expect(wrapper.exists()).toBeTruthy()
    expect(wrapper.text()).toContain('project.newProjec')
  })

  it('should disappear if props change', async () => {
    wrapper = await mountSuspended(MoleculeFormProject, {
      global: {
        plugins: [i18n],
        stubs: {
          teleport: true
        }
      },
      props: {
        dialogVisible: false
      }
    })

    expect(wrapper.text()).not.toContain('Nouveau projet')

  })

  it('should emit event when the dialog close', async () => {
    const closeButton = wrapper.findComponent(Button)

    await closeButton.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted()).toHaveProperty('toggle-dialog')

  })

  it('should be able to navigate inside Stepper', async () => {
    expect(wrapper.find('[id$="steppanel_1"]').attributes('style')).toBeUndefined()
    expect(wrapper.find('[id$="steppanel_2"]').attributes('style')).toContain('display: none')

    await clickPanelButton(wrapper, 1, 'next-button')

    expect(wrapper.find('[id$="steppanel_2"]').attributes('style')).toBeUndefined()
    expect(wrapper.find('[id$="steppanel_1"]').attributes('style')).toContain('display: none')

    const prevButton = wrapper.find('[id$="steppanel_2"] .cancel-button')
    expect(prevButton.text()).toContain('actions.previous')
    await prevButton.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[id$="steppanel_1"]').attributes('style')).toBeUndefined()
    expect(wrapper.find('[id$="steppanel_2"]').attributes('style')).toContain('display: none')
  })

  it('should be able to create project ', async () => {
    mocks.createProjectProjectPost.mockReset()
    mocks.createProjectProjectPost.mockResolvedValue({id: 5})

    const inputs = wrapper.findAllComponents(InputText)
    await inputs.at(0).setValue("Title test")
    await inputs.at(1).setValue("Description test")

    await clickPanelButton(wrapper, 1, 'next-button') // step1 -> step2
    await clickPanelButton(wrapper, 2, 'next-button') // step2 -> step3

    await selectTypes(wrapper, ['Span', 'Segmentation'])
    await wrapper.vm.$nextTick()

    await wrapper.find('[id$="steppanel_3"] .next-button').trigger('click')
    await flushPromises()

    expect(mocks.createProjectProjectPost).toHaveBeenCalledWith({
      body: {
        title: "Title test",
        description: "Description test",
        allow_skip: true,
        control_weights: 10,
        created_by: 'user',
        empty_annotations: true,
        is_published: false,
        pinned_at: null,
        status: "draft",
      }
    })
    expect(mocks.createStepStepPost).toHaveBeenCalledTimes(2)
  })

  it('should trigger title missing error ', async () => {
    const createButton = wrapper.find('[id$="steppanel_3"] .next-button')
    expect(createButton.text()).toContain('actions.create')

    await createButton.trigger('click')
    expect(consoleMock).toHaveBeenCalledWith("Le titre est requis")
  })

  it('should trigger project error if call fails ', async () => {
    const inputs = wrapper.findAllComponents(InputText)
    await inputs.at(0).setValue("Title test")
    await inputs.at(1).setValue("Description test")

    await clickPanelButton(wrapper, 1, 'next-button')
    await clickPanelButton(wrapper, 2, 'next-button')

    await selectTypes(wrapper, ['Span', 'Segmentation'])

    mocks.createProjectProjectPost.mockReset()
    mocks.createProjectProjectPost.mockRejectedValue(new Error('custom error'))

    await wrapper.find('[id$="steppanel_3"] .next-button').trigger('click')
    await flushPromises()
    expect(consoleMock).toHaveBeenCalledWith("🚨 API Error Caught:", new Error("custom error"))
  })

  it('should trigger step error if call fails ', async () => {
    const inputs = wrapper.findAllComponents(InputText)
    await inputs.at(0).setValue("Title test")
    await inputs.at(1).setValue("Description test")

    await clickPanelButton(wrapper, 1, 'next-button')
    await clickPanelButton(wrapper, 2, 'next-button')

    await selectTypes(wrapper, ['Span', 'Segmentation'])

    mocks.createProjectProjectPost.mockReset()
    mocks.createProjectProjectPost.mockResolvedValue({id: 10})
    mocks.createStepStepPost.mockReset()
    mocks.createStepStepPost.mockRejectedValue(new Error('error step'))

    await wrapper.find('[id$="steppanel_3"] .next-button').trigger('click')
    await flushPromises()
    expect(consoleMock).toHaveBeenCalledWith("🚨 API Error Caught:", new Error('error step'))
  })
})
describe('Molecule Form Project for existing Project', ()=>{
  let wrapper : VueWrapper

  beforeEach(async()=>{
    consoleMock.mockClear()
    mocks.createStepStepPost.mockClear()
    mocks.createProjectProjectPost.mockClear()
    mocks.updateProjectProjectProjectIdPut.mockClear()

    wrapper = await mountSuspended(MoleculeFormProject,{
      global:{
        plugins: [i18n],
        stubs:{
          teleport: true
        }
      },
      props:{
        project: mockedProject,
        dialogVisible: true
      }
    })
  })

  it('should mount itself', ()=>{
    expect(wrapper.exists()).toBeTruthy()
    expect(wrapper.text()).toContain('project.edit')

  })

  it('should display project info if edit mode', async () => {
    const inputs = wrapper.findAllComponents(InputText)
    expect(inputs.at(0).element.value).toBe(mockedProject.title)
    expect(inputs.at(1).element.value).toBe(mockedProject.description)

    await clickPanelButton(wrapper, 1, 'next-button') // step1 -> step2 (final)

    const selected = wrapper.findAll('.type-card-selected').map(c => c.text().trim())
    expect(selected).toContain('Span')
    expect(selected).toContain('Segmentation')
  })

  it('should be able to update project ', async () => {
    const saveButton = wrapper.find('[id$="steppanel_2"] .next-button')
    expect(saveButton.text()).toContain('actions.save')

    await clickPanelButton(wrapper, 1, 'next-button')

    await selectTypes(wrapper, ['Auto-summary', 'Transcription'])

    mocks.updateProjectProjectProjectIdPut.mockReset()
    mocks.updateProjectProjectProjectIdPut.mockResolvedValue({id: 8})
    mocks.createStepStepPost.mockReset()
    mocks.createStepStepPost.mockResolvedValue({id: 8})

    await wrapper.find('[id$="steppanel_2"] .next-button').trigger('click')
    await flushPromises()

    expect(mocks.updateProjectProjectProjectIdPut).toHaveBeenCalledWith({
      path: { project_id: mockedProject.id },
      body: { title: mockedProject.title, description: mockedProject.description }
    })
  })

  it('should trigger title missing error ', async () => {
    const inputs = wrapper.findAllComponents(InputText)
    await inputs.at(0).setValue("")

    await wrapper.find('[id$="steppanel_2"] .next-button').trigger('click')
    expect(consoleMock).toHaveBeenLastCalledWith('Le titre est requis')
  })

  it('should trigger project error if call fails ', async () => {
    mocks.updateProjectProjectProjectIdPut.mockReset()
    mocks.updateProjectProjectProjectIdPut.mockRejectedValue(new Error('custom error'))

    await wrapper.find('[id$="steppanel_2"] .next-button').trigger('click')
    await flushPromises()
    expect(consoleMock).toHaveBeenCalledWith("🚨 API Error Caught:", new Error("custom error"))
  })

  it('should trigger step error if call fails ', async () => {
    await clickPanelButton(wrapper, 1, 'next-button')
    await selectTypes(wrapper, ['Auto-summary'])

    mocks.updateProjectProjectProjectIdPut.mockReset()
    mocks.updateProjectProjectProjectIdPut.mockResolvedValue({id: 10})
    mocks.createStepStepPost.mockReset()
    mocks.createStepStepPost.mockRejectedValue(new Error('error step'))

    await wrapper.find('[id$="steppanel_2"] .next-button').trigger('click')
    await flushPromises()
    expect(consoleMock).toHaveBeenCalledWith("🚨 API Error Caught:", new Error('error step'))
  })
})


