import {defineStore} from 'pinia'
import { Project, Step, Task, type TaskListDto } from '~/api/generate'

interface ProjectParametersResponse {
  redundancy: number
  completeness_rate: number
  allow_empty_annotation: boolean
  max_tasks_per_person: number
  allow_skip: boolean
}

interface TargetTask {
  step_id: number
  task_id: number
}

export const useRefreshStore = defineStore('refresh', {
  state: () => {
    return {
      data: [] as Record<string,any>,
      project: [] as Record<string,any>,
      tasks: [],
      step_settings: [] as Record<string,any>,
      project_number: 0 as number,
      last_index: 0 as number,
      strategy_parameters: {
        redundancy: 1,
        completeness_rate: 100,
        allow_empty_annotation: true,
        max_tasks_per_person: 1,
        allow_skip: true,
      } as ProjectParametersResponse,
      // The step/task to land on when the project page opens next — set right
      // before navigating back to a project (after finishing a task, or via
      // the breadcrumb) so `/projects/:id` stays a clean, shareable URL
      // instead of carrying `step_id`/`task_id` query params. Consumed once
      // by the project page, which clears it immediately after reading it.
      target_task: null as TargetTask | null,
    }
  },
  actions: {
    setData(newData) {
      //store works
      this.data = newData
    },
    setTargetTask(step_id: number, task_id: number) {
      this.target_task = { step_id, task_id }
    },
    clearTargetTask() {
      this.target_task = null
    },
    setProjectNumber(newNumber:number | null){
      // 0 is a valid count (no projects), so only reject null/NaN.
      if(newNumber == null || Number.isNaN(newNumber)) throw new TypeError(useNuxtApp().$i18n.t('error.refresh.invalidProjectNumber'))
      this.project_number = newNumber
    },
    setParameters(newParams: Partial<ProjectParametersResponse>) {
      this.strategy_parameters = { ...this.strategy_parameters, ...newParams }
    },
    async fetchProjects(skip: number, limit: number, search?: string, sort?: { sort_order: string }) {
      const default_limit = window.innerWidth > 1600 ? 20 : 16
      const { access_token } = storeToRefs(useAuth())
      const trimmedSearch = search?.trim()
      const res = await client.get({
        query: {
          skip: skip ?? this.last_index,
          limit: limit ?? default_limit,
          // Backend search by project name (title, priority field) / description.
          // Omitted when empty so the default listing behaviour is preserved.
          ...(trimmedSearch ? { search: trimmedSearch } : {}),
          ...(sort ? { sort_order: sort.sort_order } : {}),
        },
        url: '/projects/summary',
        headers: { Authorization: `Bearer ${access_token.value}` },
        onResponse: (context) => {
          if (context.response.headers.get('x-total-count') != null)
            useRefreshStore().setProjectNumber(
              parseInt(context.response.headers.get('x-total-count')),
            );
        },
      });

      if(skip != undefined) this.last_index = skip
      const data =  res
      this.data = data;

      return data
    },
    /**
    * @brief Run in every /tasks/id/ url
    **/
    async fetchTasks(projectid?: number, saveToData = true, task_id?: number) {
      const res = await Project.readProjectProjectProjectIdGet({path:{project_id : projectid ?? useRoute().query.project_id,}})
      const data =  res
      const tasks = (data.steps || [])
        .flatMap((step: any) => step.tasks || [])

      this.tasks = tasks
      if(saveToData) this.data = data;

      if (!data?.steps) throw Error('tasks does not have step')
      if(task_id){
        const step = data.steps.find(step=>step.tasks?.find(task=>task_id == task.id)) as StepDetailDto
        if(step){
          this.step_settings = (await Step.updateStepSettingsStepStepIdSettingsPut({
                  path: { step_id: step.id },
                  // The generated client types every body value as `object | Ref<object>`,
                  // which a settings dict holding booleans and numbers never matches
                  body: (step.settings ?? {}) as Record<string, object>
                })).settings
        }
      }
      return data
    },
    async fetchAnnotations(taskid: number){
    const res = await Task.readTaskTaskTaskIdGet({path:{task_id: taskid}})
      this.data = res
      return res
    },
  },
  getters: {
    getData(state) {
      return state.data
    },
    getProject(state){
      return state.data as TaskListDto
    },
    getProjectNumber(state){
      return state.project_number
    },
    getStepSettings(state){
      return state.step_settings
    },
    getParameters: (state) => state.strategy_parameters,
    getTasks: (state) => state.tasks
  }
})
