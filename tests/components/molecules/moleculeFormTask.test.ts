import PrimeVue from 'primevue/config'
import { expect, describe, it, vi, beforeAll, beforeEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { flushPromises, mount } from '@vue/test-utils'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import {
  Button,
  Dialog,
  StepList,
  Stepper,
  StepPanels,
  Step,
  FileUpload,
  Tab
} from 'primevue'
import MoleculeFormTask from '~/components/molecules/MoleculeFormTask.vue'
import { createI18n } from 'vue-i18n'

import { Media } from '~/api/generate/sdk.gen'
import { Task } from '~/api/generate/sdk.gen'
import { Annotation } from '~/api/generate/sdk.gen'

const mockedStepObject = {
  id: 3,
  title: 'Step #3',
  description: 'Step description',
  annotation_type: 'transcription',
  status: 'draft',
  project_id: 1,
  redundancy: 1,
}

const i18n = createI18n({
  legacy: false,
  locale: 'fr'
})

describe('Molecule Form Task', () => {
  let wrapper: VueWrapper

  beforeAll(() => {
    mockNuxtImport('useToast', () => () => ({ add: vi.fn() }))

    mockNuxtImport('useAuth', () => () => ({
      userEmail: ref('user@localhost.com')
    }))

    vi.mock('~/api/generate/sdk.gen', async (importOriginal) => {
      const original = await importOriginal()

      return {
        ...original,
        Media: {
          createMediaMediaPost: vi.fn().mockResolvedValue({ id: 2 })
        },
        Task: {
          createTaskTaskPost: vi.fn().mockResolvedValue({ id: 10 }) // IMPORTANT FIX
        },
        Annotation: {
          createAnnotationAnnotationPost: vi.fn().mockResolvedValue({ id: 3 })
        }
      }
    })
  })

  beforeEach(async () => {
    vi.clearAllMocks()

    wrapper = mount(MoleculeFormTask, {
      global: {
        stubs: {
          teleport: true
        },
        plugins: [PrimeVue, i18n],
        components: {
          Dialog,
          Stepper,
          StepList,
          Step,
          StepPanels,
          FileUpload,
          Tab,
          Button
        }
      },
      props: {
        dialogVisible: true,
        stepObject: mockedStepObject
      }
    })
  })

  it('should mount', async () => {
    expect(wrapper.exists()).toBeTruthy()
    expect(wrapper.findComponent(FileUpload).exists()).toBeTruthy()
    expect(wrapper.findAllComponents(Button).length).toBeGreaterThan(0)
  })

  it('Create Task manually (from upload flow)', async () => {
    // ✅ DIRECTLY inject fileData (bypass FileUpload/FileReader)
    wrapper.vm.fileData = [
      {
        asset: {
          url: 'http://example.com',
          media_type: 'video',
          player_parameters: {}
        },
        data: [{ label: 'test' }]
      }
    ]

    wrapper.vm.fileName = 'fallback-name'
    wrapper.vm.name = 'test-task'
    wrapper.vm.activeTab = 'manual'
    wrapper.vm.instruction = 'instruction text'

    await wrapper.vm.$nextTick()

    // ✅ safer button selection
    const createBtn = wrapper
      .findAll('button')
      .find(b => b.text().includes('actions.create'))

    expect(createBtn).toBeTruthy()

    await createBtn!.trigger('click')

    await flushPromises()
    await new Promise(r => setTimeout(r, 0))

    // ======================
    // ASSERTIONS
    // ======================

    expect(Media.createMediaMediaPost).toHaveBeenCalledOnce()
    expect(Task.createTaskTaskPost).toHaveBeenCalledOnce()
    expect(Annotation.createAnnotationAnnotationPost).toHaveBeenCalledOnce()

    // Media payload
    expect(Media.createMediaMediaPost).toHaveBeenCalledWith({
      body: {
        url: 'http://example.com',
        type: 'video',
        player_parameters: {}
      }
    })

    // Task created with media_id = 2 (from mock)
    expect(Task.createTaskTaskPost).toHaveBeenCalledWith({
      body: expect.objectContaining({
        name: expect.any(String),
        media_id: 2,
        step_id: mockedStepObject.id
      })
    })

    // Annotation uses task.id = 10 (FIXED mock)
    expect(Annotation.createAnnotationAnnotationPost).toHaveBeenCalledWith({
      body: {
        annotation: expect.objectContaining({
          user_email: 'user@localhost.com',
          task_id: 10
        }),
        association: {
          annotation_id: 0,
          task_id: 10,
          direction: 'in'
        }
      }
    })

    expect(wrapper.emitted('toggle-dialog')).toBeTruthy()
    expect(wrapper.emitted('refresh-data')).toBeTruthy()
  })
})