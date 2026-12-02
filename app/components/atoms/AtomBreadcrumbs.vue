<template>
  <h1 v-if="isDashboard" class="h-[49px] flex items-center px-4 text-base font-bold text-gray-800 dark:text-surface-100 bg-secondary">
    {{ t('breadcrumb.home') }}
  </h1>
  <Breadcrumb v-else :home="home" class="breadcrumb-container h-[49px] !py-0 border-0" style="font-size: 12px;line-height:14px;">
    <template #item="{ props }">
      <div class="flex items-center gap-[5px]">
        <template v-for="(breadcrumbItem, index) in newBreadCrumbs" :key="index">
          <span v-if="index > 0" class="breadcrumb-separator text-gray-500 dark:text-surface-300">/</span>
          <span
              v-if="index === newBreadCrumbs.length - 1"
              class="breadcrumb-item breadcrumb-current text-gray-800 dark:text-surface-100">
            <span v-if="breadcrumbItem.icon" :class="breadcrumbItem.icon" :aria-label="breadcrumbItem.ariaLabel" />
            {{ breadcrumbItem.label }}
          </span>
          <router-link v-else v-slot="{ navigate }" :to="breadcrumbItem.route" custom>
            <a v-bind="props.action" class="breadcrumb-item text-gray-500 dark:text-surface-300 cursor-pointer" @click.prevent="breadcrumbItem.onBeforeNavigate?.(); navigate()">
              <span v-if="breadcrumbItem.icon" :class="breadcrumbItem.icon" class="text-[12px] leading-[14px]" :aria-label="breadcrumbItem.ariaLabel" />
              <span v-if="breadcrumbItem.label" class="font-semibold">{{ breadcrumbItem.label }}</span>
            </a>
          </router-link>
        </template>
      </div>
    </template>
  </Breadcrumb>
</template>

<script setup>
import { useI18n } from '#imports'
import { isContinuousAnnotatorProfile } from '~/helpers/userProfiles'

const { t } = useI18n()
const localePath = useLocalePath()
const { $application } = useService();
const home = computed(() => ({
  icon: 'pi pi-home',
  ariaLabel: t('breadcrumb.home'),
  route: localePath('/dashboard')
}))
// "Annotateur en contrôle continu" is the only profile that works task by
// task instead of browsing the full project — see isContinuousAnnotatorProfile.
const isContinuousAnnotator = computed(() => isContinuousAnnotatorProfile((role) => $application.hasRole(role)));
const refresh = useRefreshStore()
const { getData } = storeToRefs(refresh)
const route = useRoute()
const isDashboard = computed(() => typeof route.name === 'string' && route.name.startsWith('dashboard'))
const newBreadCrumbs = computed(()=>{
  if (route.path.startsWith('/admin/users')) {
    return [
      {
        label:  "/ "+ t("admin.users.title"),
        route: localePath('/admin/users'),
      }
    ]
  }
  if (route.path.startsWith('/admin/roles')) {
    return [
      {
        label: "/ "+ t("admin.roles.title"),
        route: localePath('/admin/roles'),
      },
    ]
  }
  const bd = [home.value]
  if (getData.value?.step){
    bd.push({
      label: getData.value.step.project.title,
      route: !isContinuousAnnotator.value
        ? localePath(`/projects/${getData.value.step.project.id}`)
        : localePath('/dashboard'),
      // Carry the step/task to land on via the store instead of the URL, so
      // "/projects/:id" stays a clean link when coming back from a task.
      onBeforeNavigate: !isContinuousAnnotator.value
        ? () => refresh.setTargetTask(getData.value.step_id, getData.value.id)
        : undefined,
    })
    bd.push({
      label:("( "+getData.value?.step_id+" ) "+getData.value?.name ),
      route: !isContinuousAnnotator.value
       ?localePath(`/tasks/${getData.value?.id}`)
       : localePath('/dashboard')
       })
  }
  else{
    bd.push({
      label:getData.value?.title,
      route: !isContinuousAnnotator.value
        ? localePath(`/projects/${getData.value?.id}`)
        : localePath('/dashboard')
      })
  }

  return bd
})


</script>
<style>
.text-primary {
  color: #212529;
}
.font-bold {
  font-weight: bold;
}
.breadcrumb-container {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  white-space: nowrap;
}

.breadcrumb-container a {
  white-space: nowrap;
  display: inline-flex;
}

.breadcrumb-separator {
  display: inline-flex;
  align-items: center;
}
.breadcrumb-item {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}

.breadcrumb-current {
  font-weight: 700;
  cursor: default;
}
.font-semibold {
  font-weight: 600;
}
</style>
