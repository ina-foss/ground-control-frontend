<template>
  <div class="overflow-y-auto h-0 min-h-full flex flex-col   ">
    <!-- Placed on the breadcrumb line (header is 70px tall) via fixed positioning -->
    <div class="flex fixed right-2 top-[70px] h-[49px] items-center gap-3">
      <div class="relative flex items-center">
      <span class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 dark:text-surface-500" />
      <InputText
        v-model="searchQuery"
        type="text"
        class="dashboard-search-input w-full items-center h-[33px] pl-9!"
        :placeholder="t('project.searchPlaceholder')"
        @input="onSearchInput"
      />
    </div>
    <div>
      <span id="project-sort-label" class="sr-only">{{ t('project.sortBy') }}</span>
      <Select
        :key="`sort-${$i18n.locale}`"
        v-model="selectedSort"
        aria-labelledby="project-sort-label"
        append-to="body"
        :options="sortOptions"
        option-label="label"
        option-value="value"
        class="w-fit items-center h-[33px]"
      >
        <template #value="{ value }">
          <span class="text-[var(--grey-400)]">{{ t('project.sortBy')+' ' }} </span>
          <span class="font-bold text-black">{{ sortOptions.find(o => o.value === value)?.label }}</span>
        </template>
        <template #option="{ option }">
          <div class="flex items-center justify-between w-full gap-4">
            <span class="font-bold">{{ option.label }}</span>
            <i v-if="option.value === selectedSort" class="pi pi-check" />
          </div>
        </template>
      </Select>
    </div>
    </div>
    <div
      :class="['  w-fit h-[70px] grow ml-auto items-center fixed mr-12 flex gap-2 top-[0px] z-[1]', roleCreateProject ? 'right-[145px]' : 'right-[5px]']">
      <label id="project-status-label" class="font-semibold p-2">{{ t('project.title') }}</label>
      <Select
        :key="$i18n.locale"
        v-model="selectedStatus"
        aria-labelledby="project-status-label"
        append-to="body"
        :options="status_map"
        option-label="label"
        class="w-fit items-center h-[33px] mr-2"
        :placeholder="t('project.statusPlaceholder')"
        show-clear
      />
    </div>
    <div class="grow">
    <div ref="dashboardRef" class="p-3 grid gap-6 w-full" style="grid-template-columns: repeat(auto-fill,minmax(300px,1fr))">
      <div v-if="status === 'pending' && data?.length === 0" class="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-x-4 md:gap-y-40 mx-auto max-w-8xl px-4 xl:px-28 py-6">
        <Skeleton width="20rem" height="4rem" />
      </div>
      <Message v-if="status === 'error'" severity="error" icon="pi pi-exclamation-triangle">
        {{ projectError.message }}
      </Message>

      <MoleculeProjectCard
        v-for="(project) in filteredProjects " :key="project.id" :project=project
        />

      <div
        v-if="status !== 'pending' && status !== 'error' && filteredProjects.length === 0"
        class="col-span-full flex flex-col items-center justify-center gap-4 py-16 text-center"
      >
        <p class="text-lg font-semibold">{{ t('project.noResults') }}</p>
      </div>
    </div>
    </div>
    <div class="w-full h-fit">
      <Paginator
        v-model:first="first"
        :pt="{

        root:{
          style: { padding: '0px', height: 'fit-content',backgroundColor:'transparent' },

        },
        firstPageButton: {
            class: ['paginator-button'],
          },
          previousPageButton: {
            class: ['paginator-button'],
          },
          pageButton: {
            class: ['paginator-button'],
                  },
          nextPageButton: {
            class: ['paginator-button'],
          },
          lastPageButton: {
            class: ['paginator-button'],
          },

      }"
        class="custom-paginator sticky bg-surface-color" :always-show="true" v-model:rows="paginatorSize" :rows-per-page-options="rowsPerPageOptions" :total-records="getProjectNumber"
        template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
        @page="onPage"
      />
    </div>
  </div>
</template>

<script setup>
import _ from 'lodash'
import {useRefreshStore} from '../stores/refresh';
import {storeToRefs} from 'pinia'
import {Permission} from "../api/generate";
import MoleculeProjectCard from "~/components/molecules/MoleculeProjectCard.vue";
import {useStatusMap} from "~/helpers/statusMap";
import {useProjectSort} from "~/composables/useProjectSort";
import { useI18n } from '#imports'

const status_map = useStatusMap();
const { sortOptions, selectedSort, currentSort } = useProjectSort()
const refreshStore = useRefreshStore()
const {fetchProjects} = refreshStore
const {getProjectNumber} = storeToRefs(refreshStore)
const first = ref(0)
const selectedStatus = ref(null);
const searchQuery = ref('')
// Rows-per-page: default 8, user-selectable. Preserved across page navigation.
const paginatorSize = ref(8)
const rowsPerPageOptions = [8, 16, 32]
const { t,locale } = useI18n()

// On renomme error pour eviter un conflit avec @nuxt/test-utils/runtime
const {data,refresh, status, error: projectError} = await useAsyncData('projects-summary',async ()=>
await fetchProjects(first.value, paginatorSize.value, searchQuery.value, {
  sort_order: currentSort.value.sort_order,
}),{server:false})

// Debounce the backend search so typing does not fire a request per keystroke.
const runSearch = _.debounce(() => {
  first.value = 0
  refresh()
}, 400)

// Reset to the first page when the sort changes, then refetch with the new order.
watch(selectedSort, () => {
  first.value = 0
  refresh()
})

const onSearchInput = () => runSearch()
// Paginator navigation / rows-per-page change. PrimeVue resets `first` to 0 when
// the page size changes, so switching rows-per-page always lands on the first page.
const onPage = (event) => {
  first.value = event.first
  paginatorSize.value = event.rows
  refresh()
}

const dashboardRef = ref()
localStorage.setItem('breadcrumbItems', null);
const { $application } = useService();

const roleCreateProject = computed(() => $application.hasRole(Permission.GROUND_CONTROL_PROJECT_CREATE));

const filteredProjects = computed(() => {
  if (!data.value) return []

  if (!selectedStatus.value) return data.value

  return data.value.filter(
    p => p.status === selectedStatus.value.value
  )
})

provide('refreshProject', refresh)

</script>
<style >

.custom-paginator .paginator-button {
  height: 24px;
  width: 24px;
  font-size: 14px;
  color: #757575;
  padding: 0 12px ;
}

:root.dark .custom-paginator .paginator-button {
  color: var(--grey-200);
}

.custom-paginator .paginator-button:hover {
  background-color: #0C7DA2;
  border-radius: 50%;
  color: #ffffff;
}
.custom-paginator .paginator-button:focus {
  color: #006180;
}
.custom-paginator .paginator-button:active {
  color: #006180;
}

:root.dark .custom-paginator .paginator-button:focus,
:root.dark .custom-paginator .paginator-button:active {
  color: var(--active);
}
.custom-dropdown .p-dropdown-label  {
  color: red;
  border:red;
  font-size: 14px; /* Taille de texte personnalisée */
}
.p-step-active .p-step-title{
  color:var(--grey-900);
  font-weight: 700;
  font-size: 14px;
}
.dashboard-search-input.p-inputtext,
.dashboard-search-input.p-inputtext:enabled:hover,
.dashboard-search-input.p-inputtext:enabled:not(:placeholder-shown) {
  border: 1px solid var(--grey-200);
  border-radius: 6px;
}

.dashboard-search-input.p-inputtext:enabled:focus {
  border: 1px solid var(--blue-800);
}
</style>
