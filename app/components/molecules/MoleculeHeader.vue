<template>
  <div
    :class="isTaskPage ? 'h-[56px] px-4 py-2' : 'h-[70px] px-3'"
    class="w-full flex items-center gap-2 border-b border-[#EDEDED] justify-between bg-white dark:bg-surface-800 z-[1]"
  >
    <div class="flex items-center">
      <NuxtLink class="self-center" :to="localePath('/dashboard')">
        <AtomLogo :size="isTaskPage ? 'sm' : 'md'" />
      </NuxtLink>
      <div>
        <NuxtLink class="self-center text-title font-black pr-2"
          :class="isTaskPage ? 'text-2xl p-4' : 'text-3xl p-6'" :to="localePath('/dashboard')">Ground Control</NuxtLink>
      </div>
      <AtomIcon class="self-center" />
      <span
        v-if="config?.version === 'develop'"
        class="self-center ml-4 flex items-center gap-2 px-3 py-1 rounded-lg bg-[#B3DDF4] text-[#1E1E1E] text-sm font-medium"
      >
        <span class="pi pi-code text-xs" />
        {{ t('menu.devVersion') }}
      </span>
    </div>
    <div class="flex justify-end items-center">
      <div class="mr-4">
        <Button
        v-if="roleCreateProject && isDashboard"
        :label="t('project.newProject')"
        size="small"
        class="hover:!bg-primary"
        @click="dialogVisible = true"
      />
      <AtomAnnotationModeBadge v-if="isTaskPage" />
      <MoleculeFormProject :dialog-visible="dialogVisible" @toggle-dialog="dialogVisible = false" />
    </div>
    <div class="flex items-center" >
      <AtomAvatarHeader />
    </div>
    </div>
  </div>
</template>

<script setup>
import { useService } from '~/composables/useService';
import AtomLogo from '../atoms/AtomLogo.vue';
import AtomIcon from '../atoms/AtomIcon.vue';
import AtomAvatarHeader from '../atoms/AtomAvatarHeader.vue';
import MoleculeFormProject from './MoleculeFormProject.vue';
import {useI18n} from "#imports";
import {getApplicationConfiguration} from "~/services/dynamic-configuration-service.js";
const dialogVisible = ref(false);
const { $application } = useService();
const { t } = useI18n()
const localePath = useLocalePath()
const roleCreateProject = computed(() => $application.hasRole(Permission.GROUND_CONTROL_PROJECT_CREATE));
const route = useRoute()
const config = getApplicationConfiguration()

const isTaskPage = computed(() => route.path.includes('tasks'))

const isDashboard = computed(() =>
  typeof route.name === 'string' &&
  route.name.startsWith('dashboard')
)
</script>
