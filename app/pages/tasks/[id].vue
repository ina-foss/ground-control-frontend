<template>
  <div class="h-full">
    <OrganismAnnotation
      :data="data"
      :all-fetched="allFetched"
      :annotations-in="annotationsNormalized.in"
      :annotations-out="annotationsNormalized.out"
      @skip-annotation="handleSubmit($event, 'skip')"
      @submit-annotation="handleSubmit($event, 'submit')"
      @finish-annotation="handleSubmit($event, 'end')"
    />
    <MoleculeDialogConfirm
      v-model:visible="showLeaveDialog"
      :title="t('annotation.dialogs.leave.title')"
      :message="t('annotation.dialogs.leave.message')"
      :cancel-button="{
        label: t('actions.cancel'),
        icon: 'pi pi-times',
        severity: 'primary',
        outlined: true,
      }"
      :confirm-button="{
        label: t('actions.leave'),
        icon: 'pi pi-check',
        severity: 'primary',
      }"
      @confirm="confirmLeave"
      @cancel="cancelLeave"
    >
      <template #description>
        {{ t('annotation.dialogs.leave.description') }}
      </template>
    </MoleculeDialogConfirm>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from "vue-router";
import _ from 'lodash'
import { useI18n } from '#imports';
import { useAuth } from "~/stores/auth";
import { storeToRefs } from "pinia";
import OrganismAnnotation from "~/components/organisms/annotation/OrganismAnnotation.vue";
import { Annotation } from "~/api/generate/"
import {getHandler, patchDataBeforeSaving} from "~/composables/useAnnotationTypeRegistry"
import annotationFlow from "~/middleware/annotationFlow";

const refresh = useRefreshStore();
const route = useRoute();
const toast = useToast();
const authStore = useAuth();
const { mode } = route.query;
const { $application } = useService();
const { $handleApiError } = useNuxtApp();
const { getData,  } = storeToRefs(refresh);
const { userEmail } = storeToRefs(authStore);
const { fetchAnnotations } = refresh;
const localePath = useLocalePath()
const { t } = useI18n();
let timeAnnotationStart;
const data = ref(getData);

const showLeaveDialog = ref(false);
const bypassLeaveGuard = ref(false);
const pendingNavigation = ref<RouteLocationRaw | null>(null);

definePageMeta({
  middleware:[annotationFlow],
});


function normalizeAnnotation(result: any){
  return {...result, data : Array.isArray(result.data)? result.data : [result.data] }
}

const annotationsNormalized = computed(()=>{
  return {
    "in": annotations_in.value?.map(ano =>({...ano, result: normalizeAnnotation(ano.result) })),
    "out": annotations_out.value?.map(ano=>({...ano, result: normalizeAnnotation(ano.result) }))
  }
})

useHead({
  title: computed(() => `${getData.value.name} - Ground Control | INA`)
})

function hasUnsavedChanges(): boolean {
  return process.client && window.onbeforeunload != null;
}

function buildPendingNavigation(
  to: RouteLocationNormalizedLoaded,
): RouteLocationRaw {
  return {
    path: to.path,
    query: to.query,
    hash: to.hash,
  };
}

async function confirmLeave(): Promise<void> {
  const target = pendingNavigation.value;
  if (!target) return;

  bypassLeaveGuard.value = true;
  showLeaveDialog.value = false;
  pendingNavigation.value = null;
  window.onbeforeunload = null;

  await navigateTo(target);
}

function cancelLeave(): void {
  showLeaveDialog.value = false;
  pendingNavigation.value = null;
}

onBeforeRouteLeave((to) => {
  if (bypassLeaveGuard.value) return true;
  if (!hasUnsavedChanges()) return true;

  pendingNavigation.value = buildPendingNavigation(to);
  showLeaveDialog.value = true;
  return false;
});

const { data: project } = await useAsyncData(
  `annotations_${route.params.id}`,
  async () => await fetchAnnotations(route.params.id),
);

const { data: dataProject, execute: loadProject, refresh: refresh_project } = useLazyAsyncData(
  `project_${route.query.project_id}`,
  async () => {
    const project = await Project.readProjectProjectProjectIdGet({
      path:{
        project_id : route.query.project_id,
      }
    });
    return project;
  },
  {
    server: false,
  },
);

const {
  data: relevantTask,
  refresh: refreshRelevantTask,
} = useLazyAsyncData(
  `relevant_task_${route.query.project_id}`,
  () =>
    Project.getRelevantTaskForProjectProjectProjectIdRelevantTaskGet({
      path: {
        project_id: route.query.project_id,
      }
    }),
  {
    server: false,
  },
);

const annotation_bool = reactive({
  in: false,
  out: false,
});

const { data: annotations_in, status: status_in } = useLazyAsyncData(
  `annotations_in_${route.params.id}`,
  async () =>
    await Annotation.getAnnotationByTaskIdAnnotationsTaskIdGet({
      path: {
        task_id: data.value.id
      },
      query: {
        direction: "in"
      }
    }),
  {
    server: false,
  },
);

const {
  data: annotations_out,
  status: pending_out,
  refresh: refresh_out,
} = useAsyncData(
  'annotation_out',
  async () =>
    await Annotation.getAnnotationByTaskIdAnnotationsTaskIdGet({
      path: {
        task_id: data.value.id
      },
      query: {
        user_email: route.query.email,
        direction: "out"
      }
    }),
  {
    server: false,
    immediate: false,
  },
);

if(route.query.email){
  refresh_out();
}

const pluginStore = usePluginStore();

// Holds the status of the plugin fetch
const pluginFetched = ref(false);

if (!pluginFetched.value) {
  (async () => {
    try {
      if (data.value.step.annotation_type !== "transcription") {
        await pluginStore.updatePluginList(
          data.value.step_id,
          data.value.step.annotation_type,
        );
      }
      await pluginStore.initialFetch();
      pluginFetched.value = true;
    } catch (error) {
      console.error(error);
      pluginFetched.value = true;
    }
  })();
}

const allFetched = computed(() => {
  return (
    status_in.value != "pending" &&
    (pending_out.value != "pending" || annotations_out.value) &&
    pluginFetched.value
  );
});

const annotationInfo = computed(() => {
  const annotation = annotations_out.value?.find(
    (a) => a.user_email == userEmail.value || a.user_email == route.query.email
  );

  if (!annotation) return null;

  const index = annotations_out.value!.indexOf(annotation);
  return {
    index,
    id: annotation.id,
    status: annotation.annotation_status,
    email: annotation.user_email,
  };
});


const submitExistantAnnotation = (action, timeSpent, options) => {
  const result = _.cloneDeep(annotationsNormalized.value.in[0].result)
  const patchedResult = {...result, data: patchDataBeforeSaving(result.data,data.value.step.annotation_type,timeSpent)}

  // L'utilisateur a déjà une annotation associée à cette tâche
  let promise;
  if (action === "submit") {
    refresh_out()
    promise =
      Annotation.updateAnnotationResultAnnotationAnnotationIdPatch({
        path: {
          annotation_id: annotationInfo.value?.id
        },
        body: patchedResult,
      }
      );
  } else {
    promise =
      Annotation.finishAnnotationAnnotationFinishAnnotationIdPatch({
        path: {
          annotation_id: annotationInfo.value?.id
        },
        body: patchedResult,
      }
      );
  }
  promise
    .then(async () => {
      if (options.showToast) {
        toast.add({
          severity: "info",
          summary:
            action === "submit"
              ? options?.message ?? "Cette annotation a été mise à jour"
              : "Cette annotation est terminée",
          life: 4000,
        });
        if (annotations_out.value[annotationInfo.value.index].annotation_status === Status.SKIPPED) {
          toast.add({
            severity: "warn",
            summary:"Cette tâche a été abandonnée par un autre utilisateur. Vous pouvez toujours continuer à annoter si vous le souhaitez.",
            life: 6000,
          });
        }
        await loadProject();
      }
      if (action === "end") {
        await refreshRelevantTask();
        const nextTaskId = relevantTask.value?.task_ids?.[0];
        if (!isAdmin.value && !nextTaskId) {
          toast.add({
            severity: "info",
            summary: "Merci pour votre travail !",
            detail:
              "Aucune tâche en attente. \nDe nouvelles tâches vous seront bientôt attribuées.",
            life: 5000,
          });
        }
        if (isAdmin.value) {
          navigateTo({ path: `/projects/${route.query.project_id}` })
        } else if (!nextTaskId) {
          navigateTo({
            path: "/dashboard",
          });
        } else {
          refresh_project()
          navigateTo({
            path: localePath(`/tasks/${nextTaskId}`),
            query: {
              email:userEmail.value,
              project_id: route.query.project_id,
              mode,
            },
          });
        }
      }
    })
    .then(() => {
      window.onbeforeunload = null;
    })
    .then(() => {
      Annotation.getAnnotationByTaskIdAnnotationsTaskIdGet({
        path: {
          task_id: data.value.id
        },
        query: {
          user_email: userEmail.value,
          direction: "out"
        }
      })
        .then((res) => (annotations_out.value = res))
        .then(() => (annotation_bool.out = true));
    })
    .then(() => {
      window.onbeforeunload = null;
    })
    .then(() => {
      refresh_out();

    });
};

const submitNewAnnotation = (action, timeSpent, options) => {
  const result = _.cloneDeep(annotationsNormalized.value.in[0].result)

  const patchedResult = {...result, data: patchDataBeforeSaving(result.data,data.value.step.annotation_type,timeSpent)}

  Annotation.createAnnotationAnnotationPost({
    body:{
      annotation: {
        user_email: userEmail.value,
        task_id: data.value.id,
        result: patchedResult,
        annotation_status:
          action === "submit"
            ? Status.IN_PROGRESS
            : Status.DONE,
        version: 1,
      },
      association: {
        annotation_id: 0,
        task_id: data.value.id,
        direction: "out",
      }
    }
  })
    .then(() => {
      refresh_out();
    })
    .then(() => {
      window.onbeforeunload = null;
    })
    .then(async () => {
      if (options.showToast) {
        toast.add({
          severity: "info",
          summary:
            action === "submit"
              ? "Annotation créée"
              : "Annotation créée et terminée",
          life: 5000,
        });
        await loadProject();
      }
      if (action === "end") {
        if (!isAdmin.value && !dataProject.value?.tasks_to_annotate) {
          toast.add({
            severity: "info",
            summary: "Merci pour votre travail !",
            detail:
              "Aucune tâche en attente. \nDe nouvelles tâches vous seront bientôt attribuées.",
            life: 5000,
          });
        }
        isAdmin.value ? setTimeout(() => {
          window.location.reload();
        }, 1000): navigateTo({
          path: "/dashboard",
        }) ;
      }
    });
};

onMounted(() => {
  timeAnnotationStart = new Date().getTime();
});

const handleSubmit = async (event, action) => {
  const timeAnnotationEnd = new Date().getTime();

  const timeSpentOnScreen = (timeAnnotationEnd - timeAnnotationStart) / 1000;

  timeAnnotationStart = timeAnnotationEnd;
  if (action === "skip") {
    try {
      const annotationId = annotationInfo.value?.id;
      await Annotation.skipAnnotationAnnotationSkipAnnotationIdPatch(
        {
          path:{
            annotation_id : annotationId
          }
        }
      );
      if (event.options?.showToast) {
        toast.add({
          severity: "info",
          summary: "Cette annotation a été abandonnée",
          life: 4000,
        });
      }
      isAdmin.value ? navigateTo({
        path: `/projects/${route.query.project_id}`,
      }) : navigateTo({
        path: "/dashboard",
      })
    } catch (error) {
      console.error("Failed to skip annotation:", error);
      $handleApiError(error);
    }
    return;
  }

  if (
    mode == "edit" &&
    data.value.status != Status.ARCHIVED &&
    data.value.status != Status.SKIPPED
  ) {
    if (annotationInfo.value != null) {
      submitExistantAnnotation(
        action,
        timeSpentOnScreen,
        event.options,
      );
    } else {
      submitNewAnnotation(action, timeSpentOnScreen, event.options);
    }
  }
};
</script>
<style scoped>
.p-toast-detail {
  white-space: pre-line;
}
</style>
