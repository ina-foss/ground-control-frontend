import PrimeVue from 'primevue/config'
import { expect, describe, it, vi, beforeEach, afterEach } from 'vitest'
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

import { Media, Task, Annotation } from '~/api/generate/sdk.gen'

const mockedStepObject = {
  id: 3,
  title: 'Step #3',
  description: 'Step description',
  annotation_type: 'transcription',
  status: 'draft',
  project_id: 1,
  redundancy: 1,
}

const i18n = createI18n({ legacy: false, locale: 'fr' })

// $handleApiError (from the error-handler plugin) uses useToast internally — mock
// it so no ToastService is required in the test.
vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: vi.fn() }) }))

mockNuxtImport('useAuth', () => () => ({
  userEmail: ref('user@localhost.com')
}))

vi.mock('~/api/generate/sdk.gen', async (importOriginal) => {
  const original = await importOriginal()
  return {
    ...original,
    Media: { createMediaMediaPost: vi.fn() },
    Task: { createTaskTaskPost: vi.fn() },
    Annotation: { createAnnotationAnnotationPost: vi.fn() }
  }
})

// Uploaded File helpers.
const entry = (label = 'test') => ({
  asset: { url: 'http://example.com', media_type: 'video', player_parameters: {} },
  data: [{ label }]
})
const jsonFile = (name: string, content: any = entry()) =>
  new File([JSON.stringify(content)], name, { type: 'application/json' })
const badFile = (name: string) =>
  new File(['not-valid-json{'], name, { type: 'application/json' })

describe('MoleculeFormTask — createTaskFromUpload', () => {
  let wrapper: VueWrapper
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.clearAllMocks()
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    ;(Media.createMediaMediaPost as any).mockResolvedValue({ id: 2 })
    ;(Task.createTaskTaskPost as any).mockResolvedValue({ id: 10 })
    ;(Annotation.createAnnotationAnnotationPost as any).mockResolvedValue({ id: 3 })

    wrapper = mount(MoleculeFormTask, {
      global: {
        stubs: { teleport: true },
        plugins: [PrimeVue, i18n],
        components: { Dialog, Stepper, StepList, Step, StepPanels, FileUpload, Tab, Button }
      },
      props: { dialogVisible: true, stepObject: mockedStepObject }
    })
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
    wrapper.unmount()
  })

  it('should mount', () => {
    expect(wrapper.exists()).toBeTruthy()
    expect(wrapper.findComponent(FileUpload).exists()).toBeTruthy()
  })

  it('does nothing when no file is selected', async () => {
    wrapper.vm.fileData = []
    await wrapper.vm.createTaskFromUpload()
    await flushPromises()

    expect(Task.createTaskTaskPost).not.toHaveBeenCalled()
    expect(wrapper.emitted('refresh-data')).toBeFalsy()
    expect(wrapper.emitted('toggle-dialog')).toBeFalsy()
  })

  it('creates one task for a single valid file, then refreshes, resets and closes', async () => {
    wrapper.vm.fileData = [jsonFile('task.json', entry('A'))]

    await wrapper.vm.createTaskFromUpload()
    await flushPromises()

    expect(Media.createMediaMediaPost).toHaveBeenCalledOnce()
    expect(Task.createTaskTaskPost).toHaveBeenCalledOnce()
    expect(Annotation.createAnnotationAnnotationPost).toHaveBeenCalledOnce()
    expect(Task.createTaskTaskPost).toHaveBeenCalledWith({
      body: expect.objectContaining({ media_id: 2, step_id: mockedStepObject.id })
    })
    expect(wrapper.emitted('refresh-data')).toHaveLength(1)
    expect(wrapper.emitted('toggle-dialog')).toHaveLength(1)
    expect(wrapper.vm.fileData).toHaveLength(0)
    expect(wrapper.vm.isCreating).toBe(false)
  })

  it('creates one task per file for multiple valid files and refreshes once', async () => {
    wrapper.vm.fileData = [jsonFile('a.json'), jsonFile('b.json'), jsonFile('c.json')]

    await wrapper.vm.createTaskFromUpload()
    await flushPromises()

    expect(Task.createTaskTaskPost).toHaveBeenCalledTimes(3)
    expect(Media.createMediaMediaPost).toHaveBeenCalledTimes(3)
    expect(Annotation.createAnnotationAnnotationPost).toHaveBeenCalledTimes(3)
    expect(wrapper.emitted('refresh-data')).toHaveLength(1)
    expect(wrapper.emitted('toggle-dialog')).toHaveLength(1)
  })

  it('processes valid files even if one file is invalid (partial failure)', async () => {
    wrapper.vm.fileData = [jsonFile('ok1.json'), badFile('broken.json'), jsonFile('ok2.json')]

    await wrapper.vm.createTaskFromUpload()
    await flushPromises()

    // only the 2 valid files created tasks
    expect(Task.createTaskTaskPost).toHaveBeenCalledTimes(2)
    // at least one success -> refresh, close and reset
    expect(wrapper.emitted('refresh-data')).toHaveLength(1)
    expect(wrapper.emitted('toggle-dialog')).toHaveLength(1)
    expect(wrapper.vm.fileData).toHaveLength(0)
    // the failing file is identified in the log
    expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('broken.json'), expect.anything())
  })

  it('continues processing other files when one API call fails', async () => {
    ;(Task.createTaskTaskPost as any)
      .mockResolvedValueOnce({ id: 10 })
      .mockRejectedValueOnce({ body: { raw_message: 'boom' } })
      .mockResolvedValueOnce({ id: 12 })

    wrapper.vm.fileData = [jsonFile('a.json'), jsonFile('b.json'), jsonFile('c.json')]

    await wrapper.vm.createTaskFromUpload()
    await flushPromises()

    expect(Task.createTaskTaskPost).toHaveBeenCalledTimes(3)
    // 2 files succeeded -> still refresh/close
    expect(wrapper.emitted('refresh-data')).toHaveLength(1)
    expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('b.json'), expect.anything())
  })

  it('does not refresh, close or reset when every file fails', async () => {
    wrapper.vm.fileData = [badFile('x.json'), badFile('y.json')]

    await wrapper.vm.createTaskFromUpload()
    await flushPromises()

    expect(Task.createTaskTaskPost).not.toHaveBeenCalled()
    expect(wrapper.emitted('refresh-data')).toBeFalsy()
    expect(wrapper.emitted('toggle-dialog')).toBeFalsy()
    // uploader keeps the files so the user can retry
    expect(wrapper.vm.fileData).toHaveLength(2)
    expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('x.json'), expect.anything())
    expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('y.json'), expect.anything())
    expect(wrapper.vm.isCreating).toBe(false)
  })
})
