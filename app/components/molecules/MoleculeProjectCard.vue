<template>
  <div
    class="w-full h-full p-lg rounded-md transition-all flex flex-col "
    :class="{
      'cursor-pointer hover:shadow-xl hover:scale-105 bg-white dark:bg-surface-900': isClickable,
      'cursor-not-allowed bg-[#A6A6A640]': !isClickable
     }"
    @click="handleCardClick"
  >
      <div class="flex-1 flex flex-col gap-4 pb-md">
        <div class="flex justify-between align-middle gap-4">
          <p class="font-bold text-2xl self-center">
            {{ formatTitle(project.title) }}
          </p>
          <p class="flex flex-col items-center gap-2 shrink-0">
            <Button
              style="height: 18px; width: 18px; color: #282828"
              icon="pi pi-ellipsis-h"
              severity="secondary"
              text
              rounded
              :disabled="visibleActions.length === 0"
              @click.stop.prevent="toggleMenu"
            />
            <Popover
              ref="menu"
              append-to="body"
              class="p-2 shadow-md rounded-xl"
            >
              <div class="flex flex-col gap-2 text-sm">
                <Button
                  v-for="action in visibleActions"
                  :key="action.label"
                  :label="action.label"
                  text
                  @click.stop.prevent="action.handler(project.id)"
                />
              </div>
            </Popover>
            <Button
              v-if="roleDeleteProject"
              style="height: 32px; width:32px; border-radius: 9999px; padding: 0; margin: auto;"
              severity="danger"
              text
              rounded
              aria-label="Supprimer le groupe"
              @click.stop.prevent="deleteDialog = true"
            >
              <img
                alt=""
                aria-hidden="true"
                style="
                  height: 18px;
                  width: 18px;
                  filter: brightness(0) saturate(100%) invert(48%)
                        sepia(72%) saturate(4640%) hue-rotate(337deg)
                        brightness(98%) contrast(91%);
                      "
                src="/icons/icons-svg/icons-svg/trash-icon.svg"
              >
            </Button>
            <MoleculeDialogConfirm
              v-model:visible="deleteDialog"
              :title="t('project.deleteConfirmTitle')"
              :cancel-button="{
                label: t('common.no'),
                class:'!bg-[#ffffff] !text-primary',
                size:'small'
              }"
              :confirm-button="{
                label: t('common.yes'),
                size: 'small'
              }"
              @confirm="deleteProject"
            />
            <MoleculeFormProject
              v-if="visible"
              :dialog-visible="visible"
              :project="$props.project"
              @toggle-dialog="visible = false"
            />
          </p>
        </div>
        <div
          class="flex justify-between justify-items-stretch items-center text-sm"
        >
          <div class="flex justify-between items-center justify-items-stretch gap-3">
            <span class="font-bold">
              <span style="color: #0057ff" class="mr-2">{{ project.steps_count }} </span>
              <i class="pi pi-list-check"/>
            </span>
            <Tag
              class="scale-90"
              :class="`tag-${project.status}`"
              :style="{
                color: (status_map.find(s => s.value === project.status)?.colorText) || '#000',
                backgroundColor: (status_map.find(s => s.value === project.status)?.colorBg) || '#ccc'
              }"
            >
              <span class="font-normal">
              {{ t(`project.status.${project.status}`) }}
                 </span>
            </Tag>
          </div>
        </div>
        <div
          class="text-sm text-subtitle line-clamp-2"
          style="color: #757575; font-size: 12px"
        >
          {{
            project.description
            ? project.description.charAt(0).toUpperCase() + project.description.slice(1)
            : ''
          }}
        </div>
        <div v-if="(!project.tasks_id_to_annotate || project.tasks_id_to_annotate.length === 0) && !isAdmin" class="no-task-message pl-2 bg-white dark:bg-surface-900">
          <span class="status-circle"/>
          <div>
            <p class="font-bold">{{ t('project.noPendingTasks') }}</p>
            <p>{{ t('project.assignedTasksSoon') }}</p>
          </div>
        </div>
      </div>
      <div class="mt-auto">
      <Divider :pt="{ root:{ style: 'margin-top : 0px; margin-bottom: 0px' } }" />
      <div
        class=" w-full flex justify-between mt-lg text-sm">
        <p
          v-if="project.created_at != null"
          class="self-center font-bold text-grey-900 dark:text-surface-100"
        >
          {{ $application.formatDate(project.created_at) }}
        </p>
        <Avatar
          v-tooltip.left="project.created_by"
          :label="project.created_by ? project.created_by.charAt(0).toUpperCase() : '?'"
          shape="circle"
          style="
            background-color: #0057ff;
            color: white;
            font-weight: 500;
            height: 22px;
            width: 22px;
          "
        />
      </div>
    </div>
    <MoleculeDialogConfirm
      v-model:visible="finishDialog"
      :title="t('project.finishConfirmTitle')"
      :cancel-button="{
        label: t('common.no'),
        class:'!bg-[#ffffff] !text-primary',
        size:'small'
      }"
      :confirm-button="{
        label: t('common.yes'),
        size: 'small'
      }"
      @confirm="finishProject"
    >
      <template #message>
        <Message severity="warn" class="block w-full">
          {{ t('project.tasksInProgress', { count: progressedTasksCount }) }}
        </Message>
      </template>
    </MoleculeDialogConfirm>
    <MoleculeDialogConfirm
      v-model:visible="archiveDialog"
      :title="t('project.archiveConfirmTitle')"
      :cancel-button="{
        label: t('common.no'),
        class:'!bg-[#ffffff] !text-primary',
        size:'small'
      }"
      :confirm-button="{
        label: t('common.yes'),
        size: 'small'
      }"
      @confirm="archiveProject"
    >
      <template #message>
        <Message severity="warn" class="block w-full">
          {{ t('project.tasksInProgress', { count: progressedTasksCount }) }}
        </Message>
      </template>
    </MoleculeDialogConfirm>
  </div>
</template>

<script lang="ts" setup>
import { defineEmits } from "vue";
import MoleculeFormProject from "./MoleculeFormProject.vue";
import { useService ,useI18n} from "#imports";
import type { PropType } from "vue";
import {useStatusMap} from "~/helpers/statusMap";

const status_map = useStatusMap();
const { t } = useI18n()
const localeRoute = useLocaleRoute()

const menu = ref();
const visible = ref(false);
const deleteDialog = ref(false);
const finishDialog = ref(false);
const archiveDialog = ref(false);
const progressedTasksCount = ref(0)
const authStore = useAuth()
const {userEmail} = storeToRefs(authStore)
const { project } = defineProps({
  project: { type: Object as PropType<ProjectListDtoSummary>, default: () => {} },
});

const refresh = inject("refreshProject");

const { $application } = useService();

const roleDeleteProject = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_PROJECT_DELETE),
);
const rolefinishProject = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_PROJECT_FINISH),
);
const roleArchiveProject = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_PROJECT_ARCHIVE),
);
const roleUnarchiveProject = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_PROJECT_UNARCHIVE),
);
const roleUpdateProject = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_PROJECT_UPDATE),
);
const isAdmin = computed(() => $application.hasRole(Permission.GROUND_CONTROL_PROJECT_ADMIN));

const linkTarget = computed(() => {
  if (isAdmin.value) {
    return { name: 'projects-id', params: { id: project.id } }
  } else if (project.tasks_id_to_annotate && !isAdmin.value) {
    return { name: 'tasks-id', params: { id: project?.tasks_id_to_annotate[0] } }
  }
  return null
})
const isClickable = computed(() => !!linkTarget.value)
const handleCardClick = () => {
  if (!linkTarget.value) return

  const route = localeRoute({
    name: linkTarget.value.name,
    params: linkTarget.value.params,
    query: !isAdmin.value
      ? { email: userEmail.value, project_id: project.id, mode: 'edit' }
      : undefined
  })
  if (route) navigateTo(route)
}

const { $handleApiError } = useNuxtApp();

const formatTitle = (title) => {
  if (title) {
    if (title.includes("-")) {
      title = title.replace("-", " ");
    }
    return title.charAt(0).toUpperCase() + title.slice(1);
  }
};
defineEmits(["refreshData"]);

const deleteProject = async () => {
  try {
    await Project.deleteProjectProjectProjectIdDelete({path:{project_id:project.id}});
    await refresh();
    deleteDialog.value = false;
  } catch (err) {
    console.error("Error deleting project:", err);
    $handleApiError(err);
  }
};

const finishProject = async () => {
  try {
    await Project.finishProjectProjectIdFinishPost({path:{project_id:project.id}});
    await refresh();
  } catch (err) {
    console.error("Error finishing project:", err);
    $handleApiError(err);
  } finally {
    finishDialog.value = false;
  }
};

const archiveProject = async () => {
  try {
    await Project.archiveProjectProjectIdArchivePost({path:{project_id:project.id}});
    await refresh();
  } catch (err) {
    console.error("Error archiving project:", err);
    $handleApiError(err);
  } finally {
    archiveDialog.value = false;
  }
};

const unarchiveProject = async () => {
  try {
    await Project.unarchiveProjectProjectIdUnarchivePost({path:{project_id:project.id}});
    await refresh();
  } catch (err) {
    console.error("Error archiving project:", err);
    $handleApiError(err);
  }
};

watch(
  () => finishDialog.value || archiveDialog.value,
  async (open) => {
    if (!open) return
    progressedTasksCount.value =
      await Project.getProgressedTasksCountForProjectProjectIdProgressedTasksCountPost({
        path:{
          project_id: project.id
        }
      })
  }
)

const toggleMenu = (event) => {
  menu.value.toggle(event);
};

const actions = computed(() => [
  {
    label: t('actions.modify'),
    condition: project.status !== Status.DONE && project.status !== Status.ARCHIVED && roleUpdateProject.value,
    handler: () => {
      visible.value = true;
      menu.value.hide();
    },
  },
  {
    label: t('actions.archive'),
    condition: project.status !== Status.DONE && project.status !== Status.ARCHIVED && roleArchiveProject.value  ,
    handler: () => {
      archiveDialog.value = true;
      menu.value.hide();
    },
  },
  {
    label: t('actions.finish'),
    condition: project.status !== Status.DONE && project.status !== Status.ARCHIVED && rolefinishProject.value,
    handler: () => {
      finishDialog.value = true;
      menu.value.hide();
    },
  },
  {
    label: t('actions.unarchive'),
    condition: project.status == Status.ARCHIVED && roleUnarchiveProject.value,
    handler: async() => {
      await unarchiveProject()
      menu.value.hide();
    },
  }
]);
const visibleActions = computed(() => actions.value.filter((a) => a.condition));
</script>
<style scoped >
.custom-icon-color .pi {
  color: #212529;
}

.status-circle {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 100px;
  border: 3px solid rgba(255, 119, 102, 0.5);
  background: rgba(255, 119, 102, 0.3);
  margin-right: 8px;
  vertical-align: middle;
}

.no-task-message {
  color: #333;
  font-size: 12px;
  display: flex;
  align-items: center;
}

::-webkit-scrollbar {
  width: 3px;
}
::-webkit-scrollbar-thumb {
  background: #c2c2c2;
  border-radius: 2px;
}
::-webkit-scrollbar-thumb:hover {
  background: #a0a0a0;
}


</style>
