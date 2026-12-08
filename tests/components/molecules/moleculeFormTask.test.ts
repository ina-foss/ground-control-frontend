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

  describe('optional `task` object of the uploaded JSON', () => {
    const taskBody = (call = 0) => (Task.createTaskTaskPost as any).mock.calls[call][0].body

    const upload = async (name: string, content: any) => {
      wrapper.vm.fileData = [jsonFile(name, content)]
      await wrapper.vm.createTaskFromUpload()
      await flushPromises()
    }

    it('uses name, instruction and documentation from the JSON', async () => {
      await upload('file.json', {
        ...entry('A'),
        task: { name: 'Morning news', instruction: '# Instructions\nRead the guide', documentation: '# Notice\n- Channel: X' }
      })

      expect(taskBody()).toMatchObject({
        name: 'Morning news',
        instruction: '# Instructions\nRead the guide',
        documentation: '# Notice\n- Channel: X'
      })
    })

    it('keeps the current behaviour when the JSON has no `task` object', async () => {
      await upload('file.json', entry('A'))

      expect(taskBody()).toMatchObject({ name: 'A', instruction: '' })
      expect(taskBody()).not.toHaveProperty('documentation')
    })

    it('falls back field by field when `task` is partial', async () => {
      await upload('file.json', { ...entry('A'), task: { name: 'Only a name', instruction: '   ' } })

      expect(taskBody()).toMatchObject({ name: 'Only a name', instruction: '' })
      expect(taskBody()).not.toHaveProperty('documentation')
    })

    it('falls back to the file name when there is neither `task.name` nor a label', async () => {
      await upload('fallback.json', {
        asset: { url: 'http://example.com', media_type: 'video', player_parameters: {} },
        data: [{}],
        task: { documentation: 'Some notice' }
      })

      expect(taskBody()).toMatchObject({ name: 'fallback', documentation: 'Some notice' })
    })

    it('gives the JSON priority over the values typed in the manual form', async () => {
      wrapper.vm.activeTab = 'manual'
      wrapper.vm.name = 'Typed name'
      wrapper.vm.instruction = 'Typed instruction'

      await upload('file.json', [
        { ...entry('A'), task: { name: 'From JSON', instruction: 'From JSON too' } },
        entry('B')
      ])

      expect(taskBody(0)).toMatchObject({ name: 'From JSON', instruction: 'From JSON too' })
      // the entry without `task` still follows the manual form
      expect(taskBody(1)).toMatchObject({ name: 'Typed name_B_2', instruction: 'Typed instruction' })
    })

    it('applies the rule entry by entry for a file holding several entries', async () => {
      await upload('batch.json', [
        { ...entry('A'), task: { name: 'First', documentation: 'Doc 1' } },
        entry('B'),
        { ...entry('C'), task: { name: 'Third' } }
      ])

      expect(Task.createTaskTaskPost).toHaveBeenCalledTimes(3)
      expect(taskBody(0)).toMatchObject({ name: 'First', documentation: 'Doc 1' })
      expect(taskBody(1)).toMatchObject({ name: 'B_2' })
      expect(taskBody(1)).not.toHaveProperty('documentation')
      expect(taskBody(2)).toMatchObject({ name: 'Third' })
    })

    it.each([
      ['null', null],
      ['a string', 'not an object'],
      ['an array', ['name']],
      ['non-string fields', { name: 42, instruction: {}, documentation: ['x'] }]
    ])('ignores `task` when it is %s', async (_label, task) => {
      await upload('file.json', { ...entry('A'), task })

      expect(Task.createTaskTaskPost).toHaveBeenCalledOnce()
      expect(taskBody()).toMatchObject({ name: 'A', instruction: '' })
      expect(taskBody()).not.toHaveProperty('documentation')
      expect(consoleErrorSpy).not.toHaveBeenCalled()
    })
  })
})
