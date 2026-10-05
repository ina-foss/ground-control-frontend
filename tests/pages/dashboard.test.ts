import {expect, describe, it,vi }  from 'vitest'
import Dashboard from '../../app/pages/dashboard.vue'
import MoleculeProjectCard from '~/components/molecules/MoleculeProjectCard.vue'
import { mockNuxtImport,mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { Paginator, Select, Skeleton} from 'primevue'
import { mockedProject as project } from '../mock'
import { createI18n } from 'vue-i18n'

const mockedProject = ref(project)
const mockedProjectLenght = ref(mockedProject.value.length)
const refreshStatus = ref("success")
const projectErrorRef = ref<{ message: string } | undefined>(undefined)

vi.mock('@/stores/refresh',()=>({
  useRefreshStore : vi.fn(()=>{
    return {
      getProjectNumber: mockedProjectLenght,
    }
  })
}))
const refreshProject = vi.fn()
let wrapper : VueWrapper
const i18n = createI18n({
  legacy: false,
  locale: 'fr'
})

mockNuxtImport('useToast', () => {
  return ()=>{
    vi.fn()
  }
})

const mockState = reactive({
  hasRole:true,
})

mockNuxtImport('useService',()=>{
  return ()=>{
      return {
        $application: {
          hasRole: vi.fn(()=>mockState.hasRole),
          formatDate: vi.fn().mockReturnValue(''),
        }
    }
  }
})

  mockNuxtImport('useAsyncData', () => {
    return  (key) => {
      if(key === "projects-summary"){
        return { data: mockedProject, refresh: refreshProject, status: refreshStatus, error: projectErrorRef  }
      }
      else if( key === "total_project_number"){
        return { data: mockedProjectLenght, refresh: vi.fn() }
      }
      return {data: null, refresh: vi.fn()}
    }
  })
describe('dashboard.vue', () => {

  beforeEach(async()=>{
    wrapper = await mountSuspended(Dashboard,{
    global: {
      plugins: [i18n],
      stubs: { teleport: true },
    }
  })
  })

  it('can mount dashboard', async () => {
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.text()).toContain('')
    // The paginator is always shown so the rows-per-page selector stays accessible.
    expect(wrapper.findComponent(Paginator).isVisible()).toBeTruthy()
  })


  it('should display project', async () => {
    expect(wrapper.findComponent(MoleculeProjectCard).exists()).toBe(true)
    expect(wrapper.findAllComponents(MoleculeProjectCard).length).toBe(2)
  })

  it('should change according to user role',async ()=>{
    expect(wrapper.vm.roleCreateProject).toBe(true)
    expect(wrapper.html()).toContain('right-[145px]')

    mockState.hasRole = false
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.roleCreateProject).toBe(false)
    expect(wrapper.html()).toContain('right-[5px]')

  })

  it('should default to a page size of 8 and reset to the first page when the page size changes', async ()=>{
    expect(wrapper.vm.paginatorSize).toBe(8) // default value

    // Simulate a rows-per-page change (PrimeVue resets `first` to 0).
    wrapper.vm.onPage({ first: 0, rows: 16 })
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.paginatorSize).toBe(16)
    expect(wrapper.vm.first).toBe(0)
    expect(refreshProject).toHaveBeenCalled()
  })

})


describe('Paginator', () => {
  beforeEach(async()=>{
    refreshProject.mockClear()
    mockedProjectLenght.value = 32
    wrapper = await mountSuspended(Dashboard)
  })


  it('should be visible', async ()=>{
    const paginator = wrapper.findComponent(Paginator)
    expect(paginator.exists()).toBeTruthy()
    expect(paginator.isVisible()).toBeTruthy()

  })

  it('should trigger the project fetching ', async ()=>{
    const paginator = wrapper.findComponent(Paginator)
    expect(refreshProject).not.toHaveBeenCalled()
    await paginator.find('button[class="p-paginator-next"]').trigger('click')
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(paginator.props('first')).toBe(8)
    expect(refreshProject).toHaveBeenCalled()

  })

  })

  describe("Project filter", ()=>{

  beforeEach(async()=>{
    mockedProjectLenght.value = mockedProject.value.length
    wrapper = await mountSuspended(Dashboard)
  })

    it('should be visible',async ()=>{
      const selectWrapper = wrapper.findComponent(Select)
      expect(selectWrapper.exists()).toBeTruthy()
      expect(selectWrapper.isVisible()).toBeTruthy()

    })

     it('should filter project on status', async ()=>{
 
      const selects = wrapper.findAllComponents(Select)
      const selectWrapper = selects.find(s => s.props('showClear'))!
      await selectWrapper.setValue({label:'En attente', value: 'pending'})

      expect(wrapper.findAllComponents(MoleculeProjectCard).length).toBe(1)
    })
  })

  describe('Skeleton', ()=>{

   beforeEach(async()=>{
      refreshStatus.value = 'pending'
      mockedProject.value = []
      wrapper = await mountSuspended(Dashboard)
    })

    it("should render during project fetching", async () => {
      expect(wrapper.findComponent(Skeleton).exists()).toBeTruthy()
    })
})

describe('Project search', () => {
  beforeEach(async () => {
    refreshStatus.value = 'success'
    projectErrorRef.value = undefined
    mockedProject.value = project
    mockedProjectLenght.value = project.length
    refreshProject.mockClear()
    vi.useRealTimers()
    wrapper = await mountSuspended(Dashboard, {
      global: { plugins: [i18n], stubs: { teleport: true } }
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the search input in the strategy section', () => {
    const input = wrapper.find('input.dashboard-search-input')
    expect(input.exists()).toBe(true)
    // The test i18n instance has no messages loaded, so t() echoes the key back.
    expect(input.attributes('placeholder')).toBe('project.searchPlaceholder')
  })

  it('keeps the typed value in searchQuery so it is sent to read_projects_summary', async () => {
    const input = wrapper.find('input.dashboard-search-input')
    await input.setValue('My Project')
    expect(wrapper.vm.searchQuery).toBe('My Project')
  })

  it('debounces the search and triggers a single refresh, resetting pagination', async () => {
    vi.useFakeTimers()
    const input = wrapper.find('input.dashboard-search-input')
    await input.setValue('M')
    await input.setValue('Mo')
    await input.setValue('Mon projet')
    expect(refreshProject).not.toHaveBeenCalled()
    vi.advanceTimersByTime(400)
    expect(refreshProject).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.first).toBe(0)
  })

  it('restores the normal listing when the search is emptied', async () => {
    vi.useFakeTimers()
    const input = wrapper.find('input.dashboard-search-input')
    await input.setValue('My Project')
    await input.setValue('')
    refreshProject.mockClear()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.searchQuery).toBe('')
    expect(refreshProject).toHaveBeenCalledTimes(1)
  })

  it('shows an empty state when no project matches', async () => {
    mockedProject.value = []
    mockedProjectLenght.value = 0
    wrapper = await mountSuspended(Dashboard, {
      global: { plugins: [i18n], stubs: { teleport: true } }
    })
    expect(wrapper.text()).toContain('project.noResults')
  })

  it('shows the API error through the existing Message mechanism', async () => {
    refreshStatus.value = 'error'
    projectErrorRef.value = { message: 'read_projects_summary failed' }
    wrapper = await mountSuspended(Dashboard, {
      global: { plugins: [i18n], stubs: { teleport: true } }
    })
    expect(wrapper.text()).toContain('read_projects_summary failed')
    expect(wrapper.text()).not.toContain('Aucun projet trouvé')
  })
})
