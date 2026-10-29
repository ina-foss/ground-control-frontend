<template>
  <div
    class="h-[70px] w-full flex items-center gap-2 px-3 border-b border-[#EDEDED] justify-between bg-white dark:bg-surface-800 z-[1]"
  >
    <div class="flex items-center">
      <NuxtLink class="self-center" :to="localePath('/dashboard')">
        <AtomLogo size="md" />
      </NuxtLink>
      <div>
        <NuxtLink class="self-center text-title text-3xl font-black p-6 pr-2" :to="localePath('/dashboard')">Ground Control</NuxtLink>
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
      <AtomAnnotationModeBadge v-if="$route.path.includes('tasks')" />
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

const isDashboard = computed(() =>
  typeof route.name === 'string' &&
  route.name.startsWith('dashboard')
)
</script>
