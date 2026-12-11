<template>
  <Dialog
    :visible="dialogVisible" modal :header="t('taskForm.dialog.title')" :style="{ width: 'fit-content' }" class="bg-white dark:bg-surface-900"
    @hide="$emit('refreshData')" @after-hide="deleteDialog = false" @update:visible="emits('toggle-dialog')">
    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="upload">{{ t('taskForm.tabs.upload') }}</Tab>
        <Tab value="manual">{{ t('taskForm.tabs.manual') }}</Tab>
      </TabList>
      <TabPanels>
        <!-- ─── TAB : Télécharger ─────────────────────────────────── -->
        <TabPanel value="upload">
          <div class="grid grid-cols-1 w-[70vh] gap-3 pt-4">
            <span class="text-slate-400">{{ t('taskForm.upload.import') }}</span>
            <FileUpload
              ref="templateRef"
              :choose-label="t('actions.upload')"
              :multiple="true"
              accept="application/json"
              :show-upload-button="false"
              :show-cancel-button="false"
              :invalid-file-type-message="t('plugin.dialog.invalidFileType')"
              name="file[]"
                :pt="{
                  root: { class: 'flex-1 min-h-0 flex flex-col border border-dashed border-gray-300 dark:border-surface-700 rounded-md bg-[#fafafa] dark:bg-surface-900' },
                  buttonbar: {
                    class: 'border-b border-gray-200 dark:border-surface-700 bg-gray-50 dark:bg-surface-800',
                    style: 'z-index:20; padding:12px 16px;'
                  },
                  content: { class: 'flex-1 min-h-0 overflow-auto' },
                  chooseButton: {
                    style: `
                      font-size: 14px;
                      font-family: Lato,sans-serif;
                      font-weight: bold;
                      height: 36px;
                      padding: 8px 14px;
                      border-radius: 6px;
                      color: #FFFFFF;
                      background-color: #0B7698;
                      white-space: nowrap;                     
                    `,
                  }
              }"
              @select="onSelect($event)"
              @error="onSelect($event)"
            >
              <template #empty>
                <div class="flex items-center justify-content-center flex-col">
                    <div class="flex items-center justify-center w-16 h-16 rounded-full bg-[#0B7698]/10 text-[#0B7698] mb-4">
                      <span class="pi pi-file-arrow-up text-3xl" />
                    </div>
                    <p class="text-sm font-medium text-gray-700 dark:text-surface-200">
                      {{ t('taskForm.upload.jsonHint') }}
                    </p>
                    <p class="text-xs text-gray-400 dark:text-surface-500 mt-1">
                      {{ t('plugin.dialog.acceptedFormat') }}
                    </p>
                </div>
              </template>
              <template #content="{ files, removeFileCallback }">
                <div class="flex flex-col gap-2">
                  <div
                    v-for="(file, index) in files"
                    :key="index"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-md border border-gray-200 dark:border-surface-700 bg-white dark:bg-surface-900 hover:border-[#0B7698]/40 transition-colors"
                  >
                      <div class="flex items-center justify-center w-9 h-9 rounded-md bg-[#0B7698]/10 text-[#0B7698] flex-shrink-0">
                        <span class="pi pi-file" />
                      </div>
                      <div class="flex flex-col min-w-0 flex-1">
                        <p
                          v-tooltip.top="file.name"
                          class="text-sm font-medium text-gray-800 dark:text-surface-100 truncate"
                        >
                          {{ file.name }}
                        </p>
                        <p class="text-xs text-gray-400 dark:text-surface-500">
                          {{ formatSize(file.size) }}
                        </p>
                      </div>
                    <Button
                      icon="pi pi-times" text rounded size="small" severity="danger"
                      class="self-center hover:bg-surface-100 hover:cursor-pointer"
                      style="font-size: 15px;"
                      :disabled="isCreating"
                      :pt="{
                        root: { style: 'justify-content: center; justify-items: center; place-self: center;' },
                        icon: { style: 'max-width:24px' }
                      }"
                      @click="() => {
                        removeFileCallback(index)
                        fileData.splice(index, 1)
                      }"
                    />
                  </div>
                </div>
              </template>
            </FileUpload>
          </div>

          <div class="flex justify-end pt-6">
            <Button
              class="button"
              icon="pi pi-check"
              icon-pos="left"
              :label="isCreating ? t('task.creating') : t('actions.create')"
              :loading="isCreating"
              :disabled="isCreating"
              size="small"
              @click="createTaskFromUpload"
            />
          </div>
        </TabPanel>
        <!-- ─── TAB : Créer manuellement (Stepper Step 1 + Step 2) ── -->
        <TabPanel value="manual">
          <Stepper value="1">
            <StepList >
              <Step value="1">{{ t('taskForm.steps.info') }}</Step>
              <Step value="2">{{ t('taskForm.steps.data') }}</Step>
            </StepList>
            <StepPanels>
              <StepPanel v-slot="{ activateCallback }" value="1">
                  <div class="flex flex-col gap-4 justify-center min-w-[70vh] pr-24 pl-24 h-[260px]">
                    <div class="flex">
                      <label class="self-center w-24 pr-6">{{ t('taskForm.fields.title') }}</label>
                      <InputText
                        v-model="name"
                        :placeholder="t('taskForm.placeholders.title')"
                        autocomplete="off"
                        class="input-box flex-auto custom-placeholder"
                      />
                    </div>
                    <div class="flex">
                      <label for="task-instruction" class="self-center w-24 pr-6">{{ t('taskForm.fields.instruction') }}</label>
                      <TextArea
                        id="task-instruction"
                        v-model="instruction"
                        :placeholder="t('taskForm.placeholders.instruction')"
                        autocomplete="off"
                        class="input-box flex-auto custom-placeholder"
                      />
                    </div>
                    <div class="flex">
                      <label class="self-center w-24 pr-4">{{ t('taskForm.fields.endDate') }}</label>
                      <Calendar
                        v-model="endDate"
                        date-format="dd/mm/yy"
                        show-icon
                        class="input-box flex-auto"
                        :min-date="new Date()"
                      />
                    </div>
                  </div>
                <div class="flex justify-end pt-5">
                  <Button
                    class="button"
                    icon="pi pi-arrow-right"
                    icon-pos="left"
                    :label="t('actions.next')"
                    size="small"
                    @click="activateCallback('2')"
                  />
                </div>
              </StepPanel>
              <StepPanel v-slot="{ activateCallback }" value="2" >
                <div class="flex flex-col w-[70vh] gap-3">
                  <span class="text-slate-400 ">{{ t('taskForm.upload.import') }}</span>
                  <FileUpload
                    ref="templateRef"
                    :choose-label="t('actions.upload')"
                    :multiple="true"
                    accept="application/json"
                    :show-upload-button="false"
                    :show-cancel-button="false"
                    :invalid-file-type-message="t('plugin.dialog.invalidFileType')"
                    name="file[]"
                    :pt="{
                      root: { class: 'flex-1 min-h-0 flex flex-col border border-dashed border-gray-300 dark:border-surface-700 rounded-md bg-[#fafafa] dark:bg-surface-900' },
                      buttonbar: {
                        class: 'border-b border-gray-200 dark:border-surface-700 bg-gray-50 dark:bg-surface-800',
                        style: 'z-index:20; padding:12px 16px;'
                      },
                      content: { class: 'flex-1 min-h-0 overflow-auto' },
                      chooseButton: {
                        style: `
                          font-size: 14px;
                          font-family: Lato,sans-serif;
                          font-weight: bold;
                          height: 36px;
                          padding: 8px 14px;
                          border-radius: 6px;
                          color: #FFFFFF;
                          background-color: #0B7698;
                          white-space: nowrap;
                        `,
                      }
                    }"
                    @select="onSelect($event)"
                    @error="onSelect($event)"
                  >
                  <template #empty>
                    <div class="flex items-center justify-content-center flex-col">
                        <div class="flex items-center justify-center w-16 h-16 rounded-full bg-[#0B7698]/10 text-[#0B7698] mb-4">
                          <span class="pi pi-file-arrow-up text-3xl" />
                        </div>
                        <p class="text-sm font-medium text-gray-700 dark:text-surface-200">
                          {{ t('taskForm.upload.jsonHint') }}
                        </p>
                        <p class="text-xs text-gray-400 dark:text-surface-500 mt-1">
                          {{ t('plugin.dialog.acceptedFormat') }}
                        </p>
                    </div>
                  </template>
                    <template #content="{ files, removeFileCallback }">
                      <div class="flex flex-col gap-2 p-4">
                        <div
                          v-for="(file, index) in files"
                          :key="index"
                          class="flex items-center gap-3 px-3 py-2.5 rounded-md border border-gray-200 dark:border-surface-700 bg-white dark:bg-surface-900 hover:border-[#0B7698]/40 transition-colors"
                        >
                          <div class="flex items-center justify-center w-9 h-9 rounded-md bg-[#0B7698]/10 text-[#0B7698] flex-shrink-0">
                            <span class="pi pi-file" />
                          </div>
                          <div class="flex flex-col min-w-0 flex-1">
                            <p
                              v-tooltip.top="file.name"
                              class="text-sm font-medium text-gray-800 dark:text-surface-100 truncate"
                            >
                              {{ file.name }}
                            </p>
                            <p class="text-xs text-gray-400 dark:text-surface-500">
                              {{ formatSize(file.size) }}
                            </p>
                          </div>
                          <Button
                            icon="pi pi-times" text rounded size="small" severity="danger"
                            class="self-center hover:bg-surface-100 hover:cursor-pointer"
                            style="font-size: 15px;"
                            :disabled="isCreating"
                            :pt="{
                              root: { style: 'justify-content: center; justify-items: center; place-self: center;' },
                              icon: { style: 'max-width:24px' }
                            }"
                            @click="() => {
                              removeFileCallback(index)
                              fileData.splice(index, 1)
                            }"
                          />
                        </div>
                      </div>
                    </template>
                  </FileUpload>

                </div>
                <div class="flex justify-between pt-8">
                  <Button
      class="button button-prev mr-4" :label="t('actions.previous')" icon="pi pi-arrow-left" icon-pos="left"
                          size="small" @click="activateCallback('1')"/>
                  <Button
                    class="button"
                    icon="pi pi-check"
                    icon-pos="left"
                    :label="isCreating ? t('task.creating') : t('actions.create')"
                    :loading="isCreating"
                    :disabled="isCreating"
                    size="small"
                    @click="createTaskFromUpload"
                  />
                </div>

              </StepPanel>
            </StepPanels>
          </Stepper>
        </TabPanel>
      </TabPanels>
    </Tabs>
  </Dialog>
</template>

<script setup>

import {useAuth} from '#imports'; 
import { formatSize } from "~/utils/utils"
const { t } = useI18n()
const authStore = useAuth()
const emits = defineEmits(['toggle-dialog', 'refresh-data'])
const {dialogVisible, stepObject} = defineProps(['dialogVisible', 'stepObject'])
const {userEmail} = storeToRefs(authStore)
const { $handleApiError } = useNuxtApp()
const name = ref('')
const instruction = ref('')
const endDate = ref(null)
const fileData = ref([])
const templateRef = ref()
const deleteDialog = ref(false)
const activeTab = ref('upload')
const isCreating = ref(false)

const onSelect = (event) => {
  fileData.value = [...(event?.files ?? [])]
}

const resetUploader = () => {
  fileData.value = []
  templateRef.value?.clear?.()
}

const buildTaskName = (baseName, entry, index, count) => {
  const suffix = count > 1 ? `_${index + 1}` : ''
  if (name.value && activeTab.value === 'manual' && entry.data[0]?.label) {
    return `${name.value}_${entry.data[0]?.label}${suffix}`
  }
  if (entry.data[0]?.label) {
    return `${entry.data[0]?.label}${suffix}`
  }
  return `${baseName}${suffix}`
}

// An uploaded entry may carry an optional `task` object. Only its non-empty
// string fields are used; anything else falls back to the form values and the
// label / file name, so files without `task` behave as before.
const TASK_FIELDS = ['name', 'instruction', 'documentation']

const readTaskFields = (entry) => {
  const task = entry?.task
  if (!task || typeof task !== 'object' || Array.isArray(task)) return {}
  const fields = {}
  for (const key of TASK_FIELDS) {
    if (typeof task[key] === 'string' && task[key].trim()) fields[key] = task[key]
  }
  return fields
}

const validateEntry = (entry) => {
  if (
    stepObject.annotation_type === AnnotationType.SPAN &&
    entry.data.length > 1 &&
    entry.data[0]?.id !== "transcription-summary" &&
    entry.data[1]?.id !== "amalia-transcription"
  ) {
    throw new Error('Error parsing JSON, check your annotation type')
  }
}

const createTasksFromFile = async (file) => {
  const baseName = file.name.replace(/\.json$/i, '')
  const parsed = JSON.parse(await file.text())
  const entries = Array.isArray(parsed) ? parsed : [parsed]

  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index]
    validateEntry(entry)

    const media = await Media.createMediaMediaPost({
      body: {
        url: entry.asset.url,
        type: entry.asset.media_type,
        player_parameters: entry.asset.player_parameters
      }
    })

    const taskFields = readTaskFields(entry)

    const task = await Task.createTaskTaskPost({
      body: {
        name: taskFields.name ?? buildTaskName(baseName, entry, index, entries.length),
        instruction: taskFields.instruction ?? instruction.value,
        ...(taskFields.documentation ? { documentation: taskFields.documentation } : {}),
        data_type: TaskDataType.AMALIA,
        status: Status.DRAFT,
        expiration_date: endDate.value
          ? endDate.value.toISOString().slice(0, 19).replace('T', ' ')
          : null,
        lead_time: null,
        step_id: stepObject.id,
        media_id: media.id
      }
    })

    await Annotation.createAnnotationAnnotationPost({
      body: {
        annotation: {
          user_email: userEmail.value,
          annotation_status: Status.DRAFT,
          version: 0,
          result: entry,
          task_id: task.id
        },
        association: {
          annotation_id: 0,
          task_id: task.id,
          direction: 'in'
        }
      }
    })
  }
}

const createTaskFromUpload = async () => {
  if (!fileData.value.length) return
  const files = [...fileData.value]
  isCreating.value = true
  try {
    let anySuccess = false
    await Promise.allSettled(
      files.map(async(file) => {
        try {
          await createTasksFromFile(file)
           anySuccess = true
        } catch (error) {
          console.error(`Failed to create task from upload (${file.name}):`, error)
          $handleApiError(error)
        }    
      })
    )
    if (anySuccess) {
      emits('refresh-data')
      resetUploader()
      emits('toggle-dialog')
    }
  } finally {
    isCreating.value = false
  }
}

</script>
