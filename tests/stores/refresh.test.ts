import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useRefreshStore } from '~/stores/refresh'
import * as dynamicConfig from '~/services/dynamic-configuration-service'
import {mockedProject} from '../mock.ts'

vi.mock('@/stores/auth-store', () => ({
  useAuth: vi.fn()
}))

vi.mock('pinia', async (importOriginal) => {
  const mod = await importOriginal<any>()
  return {
    ...mod,
    storeToRefs: vi.fn(() => ({
      access_token: { value: 'GC-token' }
    }))
  }
})

vi.mock('../../api/generate/sdk.gen', () => ({
  Project: {
    readProjectsProjectsGet: vi.fn(),
    readProjectProjectProjectIdGet: vi.fn()
  },
  Task: {
    readTaskTaskTaskIdGet: vi.fn()
  }
}))

vi.mock('../../services/dynamic-configuration-service', () => ({
  getApplicationConfiguration: vi.fn()
}))

vi.stubGlobal('$fetch', vi.fn())

describe('useRefreshStore', () => {
  let store: ReturnType<typeof useRefreshStore>

  beforeEach(() => {
    setActivePinia(createPinia())
    store = useRefreshStore()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should set data correctly', () => {
    const data = [{id: 1}]
    store.setData(data)
    expect(store.data).toEqual(data)
  })

  it('should set project number correctly', () => {
    store.setProjectNumber(42)
    expect(store.project_number).toBe(42)
  })

  it('should accept 0 as a valid project number (no projects)', () => {
    store.setProjectNumber(0)
    expect(store.project_number).toBe(0)
  })

  it('should reject null/NaN project numbers', () => {
    expect(() => store.setProjectNumber(null)).toThrow(TypeError)
    expect(() => store.setProjectNumber(Number.NaN)).toThrow(TypeError)
  })

  it('should fetch tasks and update data', async () => {
    const mockTasks = mockedProject[0]
    vi.spyOn(Project, 'readProjectProjectProjectIdGet').mockResolvedValue(mockTasks)

    const data = await store.fetchTasks(123)

    expect(Project.readProjectProjectProjectIdGet).toHaveBeenCalledWith({path: {project_id:123}})
    expect(store.data).toEqual(mockTasks)
    expect(data).toEqual(mockTasks)
  })

  it('should fetch annotations and update data', async () => {
    const mockAnnotations = [{ annotation: 'Annotation 1' }]
    vi.spyOn(Task, 'readTaskTaskTaskIdGet').mockResolvedValue(mockAnnotations)

    const data = await store.fetchAnnotations(456)

    expect(Task.readTaskTaskTaskIdGet).toHaveBeenCalledWith({
      path: { task_id: 456 },
    });
    expect(store.data).toEqual(mockAnnotations)
    expect(data).toEqual(mockAnnotations)
  })

  it('should return correct getters', () => {
    const data = [{ id: 1 }]
    store.setData(data)
    store.setProjectNumber(5)

    expect(store.getData).toEqual(data)
    expect(store.getProject).toEqual(data)
    expect(store.getProjectNumber).toBe(5)
  })


it('should handle onResponse and update project_number', async () => {
  setActivePinia(createPinia())
  store = useRefreshStore()
  vi.clearAllMocks()

  const refreshStore = useRefreshStore()
  const setProjectNumberSpy = vi.spyOn(refreshStore, 'setProjectNumber')

  vi.spyOn(client, 'get').mockImplementation(async ({ onResponse }) => {
    await onResponse?.({
      response: {
        headers: { get: (key: string) => key === 'x-total-count' ? '123' : null }
      }
    })
    return [{ id: 1 }]
  })

  vi.stubGlobal('window', { innerWidth: 1920 })
  await store.fetchProjects(0, 10)
  expect(store.project_number).toBe(123)
})

it('should send the search term to the projects summary query', async () => {
  const getSpy = vi.spyOn(client, 'get').mockResolvedValue([{ id: 1 }] as any)
  vi.stubGlobal('window', { innerWidth: 1920 })

  await store.fetchProjects(0, 10, 'My Project')

  expect(getSpy).toHaveBeenCalledWith(
    expect.objectContaining({
      url: '/projects/summary',
      query: expect.objectContaining({ search: 'My Project' }),
    }),
  )
})

it('should omit the search param when the term is empty', async () => {
  const getSpy = vi.spyOn(client, 'get').mockResolvedValue([] as any)
  vi.stubGlobal('window', { innerWidth: 1920 })

  await store.fetchProjects(0, 10, '   ')

  expect(getSpy.mock.calls[0][0].query).not.toHaveProperty('search')
})
})
