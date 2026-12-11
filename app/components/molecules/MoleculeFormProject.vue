<template>
  <Dialog
      :visible="dialogVisible"
      modal
      :style="{ width: '640px' }"
      class="project-dialog bg-white dark:bg-surface-900"
      :pt="{
    pcCloseButton: {
      root: {
        class:  [
          '!bg-transparent',
          '!text-gray-500',
          '!border-0',
          '!shadow-none',
          '!rounded-full',
          'hover:!bg-gray-100',
          'hover:!text-gray-700'
        ],
        style: {
          width: '30px',
          height: '30px'
        }
      }
    }
  }"
      @update:visible="() => {
      resetForm()
      emits('toggle-dialog')
    }"
  >
    <!-- HEADER -->
    <template #header>
      <span class="header-title">{{ headerTitle }}</span>
    </template>

    <Stepper value="1" class="project-stepper">

      <!-- STEPPER HEADER -->
      <StepList class="step-list">

        <Step value="1" class="step-item">
          <span class="step-label">
            {{ t('moleculeFormProject.step.information') }}
          </span>
        </Step>

        <Step
            v-if="!project"
            value="2"
            class="step-item"
        >
          <span class="step-label">
            {{ t('moleculeFormProject.step.settings') }}
          </span>
        </Step>

        <Step
            :value="project ? '2' : '3'"
            class="step-item"
        >
          <span class="step-label">
            {{ t('moleculeFormProject.step.steps') }}
          </span>
        </Step>
      </StepList>

      <!-- PANELS -->
      <StepPanels class="step-panels">

        <!-- -------------- STEP 1 ------------------ -->
        <StepPanel
            v-slot="{ activateCallback }"
            value="1"
            class="step-panel"
        >
          <div class="project-form">
            <div class="form-intro mt-5">
              {{ t('moleculeFormProject.form.intro') }}
            </div>

            <!-- TITLE -->
            <div class="form-row">
              <label>
                {{ t('moleculeFormProject.form.title') }}
              </label>

              <div class="field-wrapper">
                <InputText
                    v-model="title"
                    :placeholder="
                    t('moleculeFormProject.form.titlePlaceholder')
                  "
                    autocomplete="off"
                    class="input-box custom-placeholder"

                />

                <InlineMessage
                    v-if="errorVisible === true && !title"
                    class="title-error"
                >
                  {{ t('moleculeFormProject.form.titleRequired') }}
                </InlineMessage>
              </div>
            </div>

            <!-- DESCRIPTION -->
            <div class="form-row">
              <label>
                {{ t('moleculeFormProject.form.description') }}
              </label>

              <InputText
                  v-model="description"
                  :placeholder="
                  t('moleculeFormProject.form.descriptionPlaceholder')
                "
                  autocomplete="off"
                  class="input-box custom-placeholder"
              />
            </div>
          </div>

          <!-- ACTIONS -->
          <div class="form-actions">

            <Button
                class="cancel-button"
                outlined
                :label="t('actions.cancel')"
                icon="pi pi-times"
                icon-pos="left"
                @click="() => {
                resetForm()
                emits('toggle-dialog')
              }"
            />

            <Button
                class="next-button"
                :label="t('actions.next')"
                icon="pi pi-arrow-right"
                icon-pos="left"
                @click="activateCallback('2')"
            />
          </div>
        </StepPanel>


        <!-- ------------- STEP 2 ------------------------ -->
        <StepPanel
            v-if="!project"
            v-slot="{ activateCallback }"
            value="2"
            class="step-panel"
        >
          <div class="settings-form">

            <!-- INTRO -->
            <div class="form-intro mt-5">
              {{ t('moleculeFormProject.settings.intro') }}
            </div>

            <div class="settings-content">

              <!-- LEFT : INPUTS -->
              <div class="settings-column">

                <div class="setting-row">
                  <label>
                    {{ t('moleculeFormProject.settings.redundancy') }}
                  </label>

                  <InputText
                      v-model="redundancy"
                      placeholder="1"
                      autocomplete="off"
                      class="setting-input"
                  />
                </div>

                <div class="setting-row">
                  <label>
                    {{ t('moleculeFormProject.settings.coverage') }}
                  </label>

                  <InputText
                      v-model="completeness_rate"
                      placeholder="100"
                      autocomplete="off"
                      class="setting-input"
                  />
                </div>

                <div class="setting-row">
                  <label>
                    {{ t('moleculeFormProject.settings.maxTasks') }}
                  </label>

                  <InputText
                      v-model="max_tasks_per_person"
                      placeholder="1"
                      autocomplete="off"
                      class="setting-input"
                  />
                </div>

              </div>

              <!-- RIGHT : SWITCHES -->
              <div class="settings-column" style="text-align: right">

                <div class="toggle-row">
                  <label>
                    {{ t('moleculeFormProject.settings.allowEmptyAnnotations') }}
                  </label>

                  <ToggleSwitch class="ml-1"
                      v-model="emptyAnnotations"
                  />
                </div>

                <div class="toggle-row">
                  <label>
                    {{ t('moleculeFormProject.settings.allowSkip') }}
                  </label>

                  <ToggleSwitch
                      v-model="allowSkip"
                  />
                </div>

              </div>

            </div>

          </div>

          <!-- ACTIONS -->
          <div class="form-actions">

            <Button
                class="cancel-button"
                outlined
                :label="t('actions.previous')"
                icon="pi pi-arrow-left"
                icon-pos="left"
                @click="activateCallback('1')"
            />

            <Button
                class="next-button"
                :label="t('actions.next')"
                icon="pi pi-arrow-right"
                icon-pos="left"
                @click="activateCallback('3')"
            />
          </div>
        </StepPanel>


        <!-- ----------------- LAST STEP --------------- -->
        <StepPanel
            v-slot="{ activateCallback }"
            :value="project ? '2' : '3'"
            class="step-panel"
        >

          <div class="steps-form">

            <!-- EXISTING STEPS -->
            <div v-if="project" class="existing-steps-section">

              <div class="form-intro">
                {{ t('moleculeFormProject.steps.alreadyPresent') }}
              </div>
              <div class="existing-steps">
        <span
            v-for="option in existingStepOptions"
            :key="option.value"
            class="existing-step-badge"
        >
          <i class="pi pi-tag"></i>
          {{ option.label  }}
        </span>
              </div>

            </div>

            <!-- SEPARATOR -->
            <div v-if="project" class="section-divider"></div>

            <!-- AVAILABLE TYPES -->
            <div class="available-section ">
              <div class="form-intro mt-5">
                {{ t('moleculeFormProject.steps.selectTypeOfStep') }}
              </div>
              <div class="types-grid">
                <div
                    v-for="type in availableType"
                    :key="type"
                    class="type-card"
                    :class="{
              'type-card-selected': selectedType.includes(type),
    'type-card-disabled': project?.id && isExistingType(type)
            }"
                    role="checkbox"
                    :aria-checked="selectedType.includes(type)"
                    tabindex="0"
                    @click="toggleType(type)"
                    @keydown.enter.prevent="toggleType(type)"
                    @keydown.space.prevent="toggleType(type)"
                >
                  <span class="type-label">
                      {{ formatTypeLabel(type) }}
                  </span>
                </div>
              </div>
              <!-- Mono/Multi -->
              <div v-if="selectedType.includes(AnnotationType.SPAN)">
                <div class="form-intro mt-5">
                  {{ t('moleculeFormProject.steps.spanType.title') }}
                </div>
                <div class="span-mode-section">
                <span class="span-mode-label">
                  {{ t('moleculeFormProject.steps.spanType.spanMode') }}
                </span>

                <div class="span-mode-toggle">
                  <button
                      type="button"
                      class="span-mode-option"
                      :class="{ 'span-mode-option-active': span_mode === SpanMode.MONO }"
                      @click="span_mode = SpanMode.MONO"
                  >
                    {{ t('moleculeFormProject.steps.spanType.spanModeOptions.mono') }}
                  </button>

                  <button
                      type="button"
                      class="span-mode-option"
                      :class="{ 'span-mode-option-active': span_mode === SpanMode.MULTI }"
                      @click="span_mode = SpanMode.MULTI"
                  >
                    {{ t('moleculeFormProject.steps.spanType.spanModeOptions.multi') }}
                  </button>
                </div>
                </div>
                <div v-if="selectedType.includes(AnnotationType.SPAN)" class="span-control-panel-section">

                  <span class="span-mode-label">
                    {{ t('moleculeFormProject.steps.spanType.new_ui.label') }}
                  </span>

                  <ToggleSwitch
                      v-model="span_new_ui"
                      :disabled="span_new_ui_preference != undefined"
                  />

                  <span v-if="span_new_ui_preference != undefined" class="span-mode-hint">
                    {{ t('moleculeFormProject.steps.spanType.new_ui.hint') }}
                  </span>

                </div>
                <div class="span-control-panel-section">
                  <span class="span-mode-label">
                    {{ t('moleculeFormProject.steps.spanType.controlPanel') }}
                  </span>

                  <ToggleSwitch
                      v-model="control_panel[AnnotationType.SPAN]"
                  />
                </div>
              </div>
              <div v-if="selectedType.includes(AnnotationType.SEGMENTATION)">
                <div class="form-intro mt-5">
                  {{ t('moleculeFormProject.steps.segmentationType.title') }}
                </div>
                <div class="span-control-panel-section">
                  <span class="span-mode-label">
                    {{ t('moleculeFormProject.steps.segmentationType.controlPanel') }}
                  </span>

                  <ToggleSwitch
                      v-model="control_panel[AnnotationType.SEGMENTATION]"
                  />
                </div>
              </div>
              <div v-if="selectedType.includes(AnnotationType.VIDEO_SEGMENTATION)">
                <div class="form-intro mt-5">
                  {{ t('moleculeFormProject.steps.videoSegmentationType.title') }}
                </div>
                <div class="span-control-panel-section">
                  <span class="span-mode-label">
                    {{ t('moleculeFormProject.steps.videoSegmentationType.controlPanel') }}
                  </span>

                  <ToggleSwitch
                      v-model="control_panel[AnnotationType.VIDEO_SEGMENTATION]"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- ACTIONS -->
          <div class="form-actions">

            <Button
                class="cancel-button"
                outlined
                :label="t('actions.previous')"
                icon="pi pi-arrow-left"
                icon-pos="left"
                @click="activateCallback(project ? '1' : '2')"
            />

            <Button
                v-if="!project"
                class="next-button"
                :label="t('actions.create')"
                icon="pi pi-check"
                icon-pos="left"
                @click="createProject"
            />

            <Button
                v-else
                class="next-button"
                :label="t('actions.save')"
                icon="pi pi-check"
                icon-pos="left"
                @click="updateProject"
            />
          </div>
        </StepPanel>
      </StepPanels>
    </Stepper>
  </Dialog>

</template>

<script setup>

import {useAuth} from '../../stores/auth';
import {SpanMode} from "#imports";

const { t } = useI18n()
const errorVisible = ref(false);
const {userEmail} = useAuth()
const {dialogVisible, project} = defineProps(['dialogVisible', 'project'])
const emits = defineEmits(['toggle-dialog'])
const title = ref(project?.title || '')
const description = ref(project?.description || '')
const allowSkip = ref(true)
const emptyAnnotations = ref(true)
const redundancy = ref( 1)
const completeness_rate = ref(100)
const max_tasks_per_person = ref(1)
const availableType = ref(Object.values(AnnotationType).sort((a, b) => a.localeCompare(b)))
const selectedType = ref(project?.steps ? project?.steps.map(type =>type.annotation_type) : [])
const span_mode = ref(SpanMode.MONO)
// step types whose task view has a control panel that can be hidden
const CONTROL_PANEL_TYPES = [AnnotationType.SPAN, AnnotationType.SEGMENTATION, AnnotationType.VIDEO_SEGMENTATION]
const defaultControlPanel = () => Object.fromEntries(CONTROL_PANEL_TYPES.map(type => [type, true]))
const control_panel = ref(defaultControlPanel())
const span_new_ui = ref(false)
const span_new_ui_preference = ref(undefined)

watch(()=>span_mode.value,(value)=>{
  if(value == SpanMode.MULTI){
    span_new_ui_preference.value = span_new_ui.value
    span_new_ui.value = true
  }
  else if(value == SpanMode.MONO){
    span_new_ui.value = span_new_ui_preference.value
    span_new_ui_preference.value = undefined
  }
})

const formatTypeLabel = (type) => {
  const labels= {
    "auto-summary": 'Auto-summary',
    "segmentation": 'Segmentation',
    "span": 'Span',
    "transcription": 'Transcription',
    "video-segmentation": 'Vidéo-segmentation',
  }
  return labels[type] ?? type
}
const toggleType = (type) => {
  if (project?.id && isExistingType(type)) {
    return
  }
  if (selectedType.value.includes(type)) {
    selectedType.value = selectedType.value.filter(
        selected => selected !== type
    )
  } else {
    selectedType.value.push(type)
  }
}
const buildStepSettings = (type) => {
  if (type === AnnotationType.SPAN) {
    return { mode: span_mode.value, control_panel: control_panel.value[type], ui: span_new_ui.value ? SpanUi.NEW : SpanUi.CLASSIC }
  }
  if (type === AnnotationType.SEGMENTATION || type === AnnotationType.VIDEO_SEGMENTATION) {
    return { control_panel: control_panel.value[type] }
  }
  return null
}
const toast = useToast()
const { $handleApiError } = useNuxtApp()
const {
  data: projectSteps,
} = useLazyAsyncData(
  () => `project_steps_${project?.id}`,
  async () => {
    if (!project?.id) return []

    return await Step.readProjectStepsProjectsProjectIdStepsGet({
      path: {
        project_id: project.id,
      },
    })
  },
  {
    server: false,
  }
)
const existingStepOptions = computed(() => {
  return (projectSteps.value || []).map(step => ({
    value: step.id,
    label: formatTypeLabel(step.annotation_type)+" (ID:"+" "+step.id+")",
  }))
})
const existingControlPanelSteps = ref([])
watch(
    projectSteps,
    async (steps) => {
      if (project?.id && steps) {
        selectedType.value = steps.map(
            step => step.annotation_type
        )
        existingControlPanelSteps.value = await Promise.all(
            steps
                .filter(step => CONTROL_PANEL_TYPES.includes(step.annotation_type))
                .map(step => Step.readStepStepStepIdGet({ path: { step_id: step.id } }))
        )
        for (const type of CONTROL_PANEL_TYPES) {
          control_panel.value[type] = existingControlPanelSteps.value
              .find(step => step.annotation_type === type)?.settings?.control_panel ?? true
        }
      }
    },
    { immediate: true }
)

const isExistingType = (type) => {
  return (projectSteps.value || []).some(
      step => step.annotation_type === type
  )
}
const headerTitle = computed(() => {
    return !project
      ? t('project.newProject')
      : t('project.editProject', { title: project?.title })
  })
  const updateProject = async () => {
  if (title.value === "") {
    toast.add({severity: "error", detail: 'Le titre est requis', summary: 'Erreur détectée'});
  } else {
    try {
      const response = await Project.updateProjectProjectProjectIdPut({
        path: {
          project_id: project?.id
        },
        body: {
          title: title.value,
          description: description.value,
        }
      });

      //added types
      const newTypes = selectedType.value.filter(
          type => !isExistingType(type)
      )
      // Assuming response is a promise
      newTypes.forEach((type, index) => {
          Step.createStepStepPost({
            body:{
              title: `Step #${index + 1}`,
              description: 'Step description',
              annotation_type: type,
              pinned_at: null,
              status: Status.DRAFT,
              project_id: response.id,
              redundancy: parseInt(redundancy.value, 10),
              completeness_rate: parseFloat(completeness_rate.value),
              allow_empty_annotation: emptyAnnotations.value,
              max_tasks_per_person: parseInt(
                  max_tasks_per_person.value,
                  10
              ),
              settings: buildStepSettings(type)
            }
          }).catch((err) => {
              console.error(err)
              $handleApiError(err)
            });
      });
      await Promise.all(
          existingControlPanelSteps.value
              .filter(step => (step.settings?.control_panel ?? true) !== control_panel.value[step.annotation_type])
              .map(step => Step.updateStepSettingsStepStepIdSettingsPut({
                path: { step_id: step.id },
                body: { ...step.settings, control_panel: control_panel.value[step.annotation_type] }
              }))
      )
      emits('toggle-dialog');
      await refreshNuxtData('projects-summary')    } catch (error) {
      $handleApiError(error)
    }
  }
};
const createProject = async () => {
  if (title.value === '') {
    toast.add({severity: "error", detail: "Le titre est requis", summary: "Erreur détectée"})
  } else {
    const {userEmail} = useAuth()
    const response = Project.createProjectProjectPost({
      body: {
        title: title.value,
        description: description.value,
        status: Status.DRAFT,
        is_published: false,
        empty_annotations: emptyAnnotations.value,
        allow_skip: allowSkip.value,
        control_weights: 10,
        pinned_at: null,
        created_by: userEmail,
      }
    })

    response
      .then(async(res) => {
        selectedType.value.forEach(async(type, index) => {
          await Step.createStepStepPost({
            body: {
              title: `Step #${index + 1}`,
              description: 'Step description',
              annotation_type: type,
              pinned_at: null,
              status: Status.DRAFT,
              project_id: res.id,
              redundancy: parseInt(redundancy.value, 10),
              completeness_rate: parseFloat(completeness_rate.value),
              allow_empty_annotation: emptyAnnotations.value,
              max_tasks_per_person: parseInt(max_tasks_per_person.value, 10),
              settings: buildStepSettings(type)
            }
          }).catch((err) => {
            console.error(err)
            $handleApiError(err)
          })
        })
      }).catch((error) => {
        $handleApiError(error)
      }) .finally(async()=>{
        // reset dialog values of create new project
      resetForm()

        emits('toggle-dialog')
      await refreshNuxtData('projects-summary')
    })
  }
}
const resetForm = () => {
  title.value = ''
  description.value = ''
  allowSkip.value = true
  emptyAnnotations.value = true
  selectedType.value = []
  redundancy.value = 1
  completeness_rate.value = 100
  max_tasks_per_person.value = 1
  errorVisible.value = false
  span_mode.value = SpanMode.MONO
  control_panel.value = defaultControlPanel()
}

</script>
<style scoped>
.header-title {
  font-size: 18px;
  font-weight: 700;
  color: #4a4a4a;
}
:deep(.p-inputtext) {
  border: 1px solid #D1D5DB ;
}

.project-dialog {
  border-radius: 8px;
  overflow: hidden;
}

.project-dialog :deep(.p-dialog-header) {
  padding: 22px 20px;
  border-bottom: none;
}

.project-dialog :deep(.p-dialog-header-close) {
  width: 30px;
  height: 30px;
}

.project-dialog :deep(.p-dialog-content) {
  padding: 0;
}


/* STEPPER*/

.project-stepper {
  width: 100%;
}

.step-list {
  background: #f7f7f7;
  min-height: 70px;
  padding: 0 18px;
  margin:0 -22px;
  display: flex;
  align-items: center;
}

.project-stepper :deep(.p-step) {
  display: flex;
  align-items: center;
  gap: 10px;

  color: #777;
  font-size: 14px;
  font-weight: 600;
}

.project-stepper :deep(.p-step-number) {
  width: 32px;
  height: 32px;
  min-width: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eeeeee;
  border: 1px solid transparent;
  color: var(--grey-900);
  font-size: 14px;
  font-weight: 700;
}

.project-stepper :deep(.p-step[data-p-active="true"] .p-step-number) {
  background: var(--blue-900);
  color: white;
  border: 1px solid var(--blue-900);
}

.project-stepper :deep(.p-step[data-p-active="true"]) {
  color: #222;
}

.project-stepper:deep(.p-step:has(~ .p-step[data-p-active="true"]) .p-step-number) {
  background: white;
  color: var(--grey-400);
  border: 1px solid var(--blue-900);
}

.project-stepper:deep(.p-step:not([data-p-active="true"]) .p-step-number) {
  background: #eeeeee;
  color: var(--grey-900);
}

.project-stepper:deep(.p-step:has(~ .p-step[data-p-active="true"]) .p-step-number) {
  background: white;
  color: var(--grey-400);
  border: 1px solid var(--blue-900);
}

.project-stepper :deep(.p-stepper-separator) {
  flex: 1;
  height: 1px;
  background: var(--grey-400);
  margin: 0 18px;
}

/*PANELS*/

.step-panels {
  padding: 0;
}

.step-panel {
  padding: 0px 20px 18px;
}

 /*FORM STEP 1*/

.project-form {
  width: 100%;
}

.form-intro {
  margin-bottom: 24px;

  color: var(--grey-900);
  font-size: 14px;
  font-weight: 700;
}

.form-row {
  display: flex;
  align-items: center;

  margin-bottom: 18px;
}

.form-row > label {
  width: 180px;
  flex-shrink: 0;

  padding-right: 15px;

  text-align: right;
  color: #333;

  font-size: 14px;
}

.field-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;

}

.input-box {
  height: 35px;
}

.form-row > .input-box,
.field-wrapper > .input-box {
  flex: none;
  width: 336px;
}

.custom-placeholder::placeholder {
  color: #757575;
}

/*ERROR*/

.title-error {
  white-space: nowrap;
  flex-shrink: 0;
}

/*ACTIONS*/

.form-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;

  gap: 14px;

  margin-top: 22px;
}

.cancel-button {
  min-width: 98px;
  height: 36px;
  color: var(--blue-950);

  border-radius: 4px;
  outline: 1px var(--blue-950) solid;
  outline-offset: -1px;
}

.next-button {
  min-width: 94px;
  height: 36px;
  background: var(--blue-800);
  border-color: var(--blue-800);
  border-radius: 4px;
  outline: 1px var(--blue-800) solid;
  outline-offset: -1px;
}

/*STEP 2*/

.settings-form {
  width: 100%;
}

.settings-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 40px;
  width: 100%;
}

.settings-column {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.setting-row {
  display: flex;
  align-items: center;
  min-height: 32px;
  min-width:102px;
  padding-left: 18px;
}

.setting-row label {
  width: 88px;
  padding-right: 12px;
  text-align: right;
  color: #333333;
  font-size: 13px;
  line-height: 16px;
}

.setting-input {
  width: 66px;
  height: 33px;
  padding: 12px 8px;
  text-align: left;
  font-size: 14px;
  font-weight:400;
}

.toggle-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 20px;
  gap: 6px;
}

/*LAST STEP*/

.steps-form {
  width: 100%;
}

.existing-steps-section {
  display: flex;
  align-items: center;
  min-height: 32px;
  padding-top:20px;
  gap: 10px;
}

.existing-steps {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom:20px;
}

.existing-step-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--blue-800);
  color: white;
  font-size: 11px;
  font-weight: 500;
}

.existing-step-badge .pi {
  font-size: 10px;
}

/*SÉPARATEUR*/

.section-divider {
  width: 100%;
  height: 1px;
  margin: -5px 0 20px;
  background: #e5e5e5;
}

.available-section {
  width: 100%;
}


.types-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 18px;
  border-radius: 8px;
  background: #f7f7f7;
}


.type-card {
  display: flex;
  align-items: center;
  min-height: 34px;
  padding: 7px 10px;
  border: 1px solid #D1D5DB;
  border-radius: 4px;
  background: white;
  cursor: pointer;
  user-select: none;
  transition:
      border-color 0.15s ease,
      background-color 0.15s ease;
}

.type-card:hover {
  border-color: var(--blue-800);
}

.type-card-selected {
  background: var(--blue-900);
  border: 1px solid var(--blue-800);
  border-radius: 4px;
}

.type-card-disabled {
  cursor: not-allowed;
  opacity: 0.9;
}

.type-label {
  color:var(--grey-500);
  font-size: 14px;
  font-weight: 700;
}
.type-card-selected .type-label {
  color: white;
}


.type-card:focus-visible {
  outline: 2px solid var(--blue-900);
  outline-offset: 1px;
}


@media (max-width: 700px) {

  .project-dialog {
    width: 95vw !important;
  }

  .step-list {
    padding: 0 12px;
  }

  .step-item {
    gap: 6px;
  }

  .step-label {
    font-size: 12px;
  }

  .settings-form {
    grid-template-columns: 1fr;
    gap: 20px;
  }
}

/* SPAN MODE */

.span-mode-section {
  display: flex;
  align-items: center;
  margin-top: -20px;
  margin-left: 18px;
  gap: 12px;
}

.span-control-panel-section {
  display: flex;
  width: fit-content;
  align-items: center;
  margin-top: 16px;
  margin-left: 18px;
  gap: 12px;
}

.span-mode-label {
  color: var(--grey-900);
  font-size: 14px;
  font-weight: 400;
}

.span-mode-hint {
  color: var(--grey-40);
  font-size: 12px;
  font-style: italic;
  font-weight: 400;
}

.span-mode-toggle {
  display: inline-flex;
  align-items: stretch;
  border-radius: 6px;
  overflow: hidden;
}

.span-mode-option {
  min-width: 60px;
  height: 36px;
  padding: 0 14px;

  border: 1px solid #d1d5db;
  background: white;

  color: var(--grey-500);
  font-size: 14px;
  font-weight: 700;

  cursor: pointer;

  transition:
      background-color 0.15s ease,
      color 0.15s ease,
      border-color 0.15s ease;
}

.span-mode-option:first-child {
  border-radius: 6px 0 0 6px;
}

.span-mode-option:last-child {
  margin-left: -1px;
  border-radius: 0 6px 6px 0;
}

.span-mode-option:hover {
  border-color: var(--blue-800);
}

.span-mode-option-active {
  position: relative;
  z-index: 1;

  background: var(--blue-900);
  border-color: var(--blue-900);

  color: white;
}

.span-mode-option:focus-visible {
  outline: 2px solid var(--blue-900);
  outline-offset: 1px;
}

</style>
