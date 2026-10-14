<template>
  <div
    class="border-surface-200 shadow-lg table-border-left"
    style="box-shadow: 0 4px 6px rgba(237, 237, 237, 1)"
  >
    <Message
      v-if="error"
      severity="error"
      icon="pi pi-exclamation-triangle"
      class="mx-3 mb-2"
    >
      {{ t('steps.tasks.loadError') }}
    </Message>

    <DataTable
      v-model:filters="filters"
      filter-display="row"
      :loading="loading"
      :global-filter-fields="['name']"
      :row-class="
        (rowData) =>
          rowData.status === Status.DRAFT
            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
            : 'hover:bg-surface-100 cursor-pointer'
      "
      class="overflow-scroll"
      table-style="table-layout: fixed; width: 100%"
      :value="tasks"
      :sort-order="0"
      breakpoint="300px"
      column-resize-mode="fit"
      :pt="{
        row: {
          class: 'p-3',
          style: { backgroundColor: 'black', color: 'white' },
        },
        style: { height: '88px', padding: '20px !important' },
      }"
      @row-click="handleRowClick($event)"
    >
      <template #empty>{{ t('steps.tasks.notFound') }}</template>
      <Column
        class="txt"
        body-class="text-sm"
        field="name"
        header="Titre"
        style="width: 17%"
        :show-filter-menu="false"
      >
        <template #editor="{ index: nestedIndex }">
          <InputText v-model="tasks[nestedIndex].name" />
        </template>
        <template #body="{ data: nestedData }">
          <div class="min-w-0">
            <p
              class=" truncate"
              @mouseenter="setNameTooltip($event, nestedData)"
              @mouseleave="hoveredTaskId = null"
            >
              <span
                :key="hoveredTaskId === nestedData.id ? `tooltip-${nestedData.id}` : `no-tooltip-${nestedData.id}`"
                v-tooltip.top="
                  nestedData.status === Status.DRAFT
                    ? `Soit sûr d'avoir la permission et activer la tâche pour la commencer`
                    : hoveredTaskId === nestedData.id
                      ? nestedData.name
                      : null
                "
              >
                {{ nestedData.name }}
              </span>
            </p>
          </div>
        </template>
        <template #filter="{ filterModel, filterCallback }">
          <InputText
            v-model="filterModel.value"
            type="text"
            placeholder="Rechercher par titre ..."
            @input="filterCallback()"
          />
        </template>
      </Column>
      <Column
        field="id"
        header="ID"
        filter-field="id"
        class="txt"
        style="width: 17%"
        body-class="p-3"
        :show-filter-menu="false"
      >
        <template #body="slotProps">
          <p>{{ slotProps.data.id }}</p>
        </template>
        <template #filter="{ filterModel, filterCallback }">
          <InputText
            v-model="filterModel.value"
            type="text"
            inputmode="numeric"
            placeholder="Rechercher par ID ..."
            @input="filterCallback()"
          />
        </template>
      </Column>
      <Column
        header="Statut"
        class="txt"
        style="width: 100px"
        field="status"
        filter-field="status"
        :show-filter-menu="false"
      >
        <template #body="{ data: nestedData }">
          <Tag
            class="mb-1 scale-90"
            style="font-weight: 500"
            :style="{
              color:
                status_map.find((s) => s.value === nestedData.status)
                  ?.colorText || '#000',
              backgroundColor:
                status_map.find((s) => s.value === nestedData.status)
                  ?.colorBg || '#ccc',
            }"
          >
            {{
              status_map.find((s) => s.value === nestedData.status)
                ?.label || nestedData.status
            }}
          </Tag>
        </template>
        <template #filter="{ filterModel, filterCallback }">
          <Dropdown
            v-model="filterModel.value"
            :options="statusOptions"
            :empty-message="'Aucune option disponible'"
            option-label="label"
            option-value="value"
            placeholder="Toutes"
            show-clear
            class="w-full"
            @change="filterCallback()"
          />
        </template>
      </Column>
      <Column
        class="txt"
        body-class="text-sm"
        header="Annotateurs"
        style="width: 12rem"
      >
        <template #body="{ data: nestedData }">
          <div @click.stop class="w-full">
            <AnnotatorVisualizer
              :user-has-annotation-review="isTaskReviewer"
              :annotation-list="nestedData.annotations"
              @avatar-click="event => navigateToTask(nestedData.id, 'read', event)"
            />
          </div>
        </template>
      </Column>
      <Column
        field="name"
        sortable
        class="txt"
        style="width: 8rem; min-width: 70px"
        body-class="p-3"
      >
        <template #header>
          <span
            class="flex justify-center items-center gap-1 text-sm font-bold"
          >
            Création
            <i
              v-tooltip="'Date de création'"
              class="pi pi-info-circle text-gray-500 cursor-help"
            />
          </span>
        </template>
        <template #body="slotProps">
          <p>
            {{
              slotProps.data.created_at
                ? new Date(slotProps.data.created_at).toLocaleDateString()
                : "__"
            }}
          </p>
        </template>
      </Column>

      <Column
        field="expiration_date"
        sortable
        data-type="date"
        style="width: 10rem"
        :show-filter-menu="false"
      >
        <template #header>
          <span
            class="flex justify-center items-center gap-1 text-sm font-bold"
          >
            Fin
            <i
              v-tooltip="'Date de fin de traitement'"
              class="pi pi-info-circle text-gray-500 cursor-help"
            />
          </span>
        </template>
        <template #body="{ data }">
          <Calendar
            :modelValue="
              data.expiration_date && new Date(data.expiration_date)
            "
            dateFormat="dd/mm/yy"
            showIcon
            :disabled="
              !roleUpdateExpirationDate ||
              data.status == Status.ARCHIVED
            "
            class="w-full"
            :invalid="data.expiration_date && new Date(data.expiration_date) < new Date()"
            :min-date="new Date()"
            @update:model-value="(value) => onExpirationDateChange(value, data)"
          />
        </template>
        <template #filter="{ filterModel, filterCallback }">
          <Dropdown
            v-model="filterModel.value"
            :options="[
              { label: 'Expirée', value: 'expired' },
              { label: 'Non expirée', value: 'active' },
            ]"
            placeholder="Toutes"
            option-label="label"
            option-value="value"
            show-clear
            class="w-full"
            @change="filterCallback()"
          />
        </template>
      </Column>
      <Column
        class="txt"
        body-class="text-sm"
        field="instruction"
        header="Instructions"
      >
        <template #body="{ data: nestedData }">
          <div
            v-if="nestedData.instruction"
            v-tooltip="t('steps.tasks.seeInstructions')"
            class="hover:bg-hover/25 rounded-full w-8.5 h-8.5 flex justify-center"
            @click.stop="$emit('instruction', $event, nestedData)"
          >
            <img
              src="/icons/icons-svg/icons-svg/list-icon-atom.svg"
              alt="instruction icon"
              style="height: 30px; width: 20px;"
            />
          </div>
        </template>
      </Column>
      <Column class="txt" body-class="text-sm" field="voir" header="Voir">
        <template #body="{ data: nestedData }">
          <Button
            severity="primary"
            outlined
            style="height: 32px; width: 32px; border-radius: 9999px; padding: 0; margin: auto;"
            text
            rounded
            title="Consulter la tâche"
            @click="consultTask(nestedData.id)"
          >
            <img
              src="/icons/icons-svg/icons-svg/view-icon.svg"
              alt="View Icon"
              style="height: 30px; width: 20px;"
            />
          </Button>
        </template>
      </Column>
      <Column
        field="activation"
        class="txt"
        body-class="text-sm !p-0"
        v-if="roleActivateTask"
        :showFilterMenu="false"
      >
        <template #header>
          <div
            class="flex justify-center items-center gap-1 text-sm font-bold w-full"
          >
            Activation
            <i
              class="pi pi-info-circle text-gray-500 cursor-help"
              v-tooltip="t('task.tooltip.eligibilityInfo')"
            />
          </div>
        </template>
        <template #filter>
          <div class="flex justify-center items-center gap-2 w-full">
            <span
              v-tooltip="
                !tasks.some(
                  (task) =>
                    task.status === Status.DRAFT ||
                    task.status === Status.SKIPPED,
                )
                  ? t('task.tooltip.noEligibleActivate')
                  : null
              "
            >
              <Button
                :label="t('task.activateAll')"
                icon="pi pi-check"
                size="small"
                outlined
                class="whitespace-nowrap"
                :severity="
                  !tasks.some(
                    (task) =>
                      task.status === Status.DRAFT ||
                      task.status === Status.SKIPPED,
                  )
                    ? 'secondary'
                    : 'primary'
                "
                :style="
                  !tasks.some(
                    (task) =>
                      task.status === Status.DRAFT ||
                      task.status === Status.SKIPPED,
                  )
                    ? {}
                    : {color: '#0B7698', borderColor: '#0B7698'}
                "
                @click="activateAllTasks(true)"
              />
            </span>
            <span
              v-tooltip="
                !tasks?.some(
                  (task) => task.status === Status.PENDING,
                )
                  ? t('task.tooltip.noEligibleDeactivate')
                  : null
              "
            >
              <Button
                :label="t('task.desactivateAll')"
                icon="pi pi-times"
                size="small"
                class="whitespace-nowrap"
                outlined
                :severity="
                  !tasks?.some(
                    (task) => task.status === Status.PENDING,
                  )
                    ? 'secondary'
                    : 'primary'
                "
                :style="
                  !tasks?.some(
                    (task) => task.status === Status.PENDING,
                  )
                    ? {}
                    : { color: '#0B7698', borderColor: '#0B7698' }
                "
                @click="activateAllTasks(false)"
              />
            </span>
          </div>
        </template>
        <template #body="{ data }">
          <div
            v-if="data.status !== Status.DONE && data.status !== Status.ARCHIVED && data.status !== Status.IN_PROGRESS"
            class="flex justify-center w-full"
          >
            <InputSwitch
              :key="data.id"
              :model-value="
                data.status !== Status.DRAFT &&
                data.status !== Status.SKIPPED
              "
              @click="activateTasks(data)"
            />
          </div>
        </template>
      </Column>
      <Column v-if="roleDeleteTask" bodyClass="!p-0" class="txt">
        <template #body="{ data: nestedData }">
          <Button
            severity="danger"
            outlined
            :disabled="nestedData.status == Status.ARCHIVED"
            @click="showDeleteTaskModal(nestedData)"
            style="height: 32px; width:32px; border-radius: 9999px; padding: 0; margin: auto;"
            text
            rounded
            title="Supprimer la tâche"
          >
            <img
              src="/icons/icons-svg/icons-svg/trash-icon.svg"
              alt="Trash Icon"
              style="
                height: 18px;
                width: 18px;
                filter: brightness(0) saturate(100%) invert(48%)
                sepia(72%) saturate(4640%) hue-rotate(337deg)
                brightness(98%) contrast(91%);
                "
            />
          </Button>
        </template>
      </Column>
      <Column class="txt" body-class="!p-0" :show-filter-menu="false">
        <template #filter>
          <div class="flex justify-center w-full">
            <Button
              v-tooltip.top="t('task.tooltip.clearFilters')"
              icon="pi pi-refresh"
              text
              rounded
              :severity="hasActiveFilters ? 'primary' : 'secondary'"
              :style="hasActiveFilters ? { color: '#0B7698' } : {}"
              @click="clearFilters"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <!-- Pagination -->
    <div class="w-full h-fit flex flex-col items-center gap-1">
      <Paginator
        v-model:first="first"
        v-model:rows="paginatorSize"
        :pt="{
          root:{
            style: { padding: '0px', height: 'fit-content', width: '100%', backgroundColor:'#ffffff' },
          },
          firstPageButton: { class: ['paginator-button'] },
          previousPageButton: { class: ['paginator-button'] },
          pageButton: { class: ['paginator-button'] },
          nextPageButton: { class: ['paginator-button'] },
          lastPageButton: { class: ['paginator-button'] },
        }"
        class="custom-paginator sticky bg-surface-color"
        :always-show="true"
        :rows-per-page-options="rowsPerPageOptions"
        :total-records="total"
        :template="paginatorTemplate"
        @page="onPage"
      />
    </div>

    <MoleculeDialogConfirm
      v-model:visible="deleteModal.visible"
      :title="`Voulez vous supprimer la tâche ${deleteModal.data.name?.slice(0, 17) != deleteModal.data.name ? deleteModal.data.name?.slice(0, 17) + '...' : deleteModal.data.name}  ? `"
      :cancel-button="{
        label: t('actions.cancel'),
        severity: 'secondary',
        variant: 'text'
      }"
      :confirm-button="{
        label: t('actions.delete'),
        icon: 'pi pi-times',
        severity: 'danger',
      }"
      @confirm="deleteTask(deleteModal.data.id)"
    />
  </div>
</template>

<script setup lang="ts">
import { FilterMatchMode, FilterService } from "@primevue/core/api";
import type { DataTableFilterMeta } from "primevue/datatable";
import { useI18n } from "#imports";
import {
  Task,
  Status,
  Permission,
  SearchMode,
  TaskSearchField,
  type ExpirationFilter,
  type TaskListPerStep,
} from "~/api/generate";
import { useStatusMap, type StatusOption } from "~/helpers/statusMap";
import { useAuth } from "~/stores/auth";

const props = defineProps<{ step: any }>();
defineEmits<{
  (e: "instruction", event: Event, task: TaskListPerStep): void;
}>();

const { t } = useI18n();
const status_map = useStatusMap();
const route = useRoute();
const localePath = useLocalePath();
const toast = useToast();
const { userEmail } = useAuth();
const { $application } = useService();
const { $handleApiError } = useNuxtApp();

// Expiration filter used by the row filter of the "Fin" column
FilterService.register("expirationFilter", (value, filter) => {
  if (!filter) return true;
  const today = new Date();
  if (filter === "active") return !value || new Date(value) >= today;
  if (filter === "expired") return value && new Date(value) < today;
  return true;
});

// ─── Roles ──────────────────────────────────────────────────────────────
const roleDeleteTask = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_TASK_DELETE),
);
const roleActivateTask = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_TASK_ACTIVATE),
);
const roleUpdateExpirationDate = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_TASK_UPDATE_EXPIRATION_DATTE),
);
const isTaskReviewer = computed(() =>
  $application.hasRole(Permission.GROUND_CONTROL_ANNOTATION_REVIEW),
);

// ─── Pagination ──────────────────────────────────────────────────────────
const first = ref(0); // offset of the first row on the current page
const paginatorSize = ref(10); // rows per page (default 10, preserved across loads)
const rowsPerPageOptions = [10, 20, 50, 100];
const total = ref(0);

// Derived page info for the "page X / Y — N tasks" report.
const currentPage = computed(() => Math.floor(first.value / paginatorSize.value) + 1);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / paginatorSize.value)),
);

// Show the page/results report only when the (filtered) query returned tasks.
const paginatorTemplate =
  "FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown";

// ─── Data ────────────────────────────────────────────────────────────────
const tasks = ref<TaskListPerStep[]>([]);
const loading = ref(false);
const error = ref<unknown>(null);
const hoveredTaskId = ref<number | null>(null);

// ─── Row filters (single source of truth, drive the server query) ─────────
// They are still bound to the PrimeVue filter row so the UI is unchanged; the
// DataTable's client-side filtering stays a harmless no-op because the server
// already returns the same rows (name uses ILIKE == CONTAINS, status/expiration
// use the same semantics).
const filters = ref<DataTableFilterMeta>({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  name: { value: null, matchMode: FilterMatchMode.CONTAINS },
  id: { value: null, matchMode: FilterMatchMode.EQUALS },
  expiration_date: { value: null, matchMode: "expirationFilter" },
  status: { value: null, matchMode: FilterMatchMode.EQUALS },
});

function buildQuery(skip: number, limit: number) {
  const search = (filters.value.name?.value ?? "").toString().trim();
  const status = filters.value.status?.value ?? undefined;
  const expiration = filters.value.expiration_date?.value ?? undefined;
  const id = (filters.value.id?.value ?? "").toString().trim();
  const taskId = id && !Number.isNaN(Number(id)) ? Number(id) : undefined;
  return {
    skip,
    limit,
    ...(search
      ? {
          search,
          search_mode: SearchMode.FUZZY,
          search_fields: [TaskSearchField.NAME],
        }
      : {}),
    ...(taskId !== undefined ? { tasks_ids: [taskId] } : {}),
    ...(status ? { status: status as Status } : {}),
    ...(expiration ? { expiration: expiration as ExpirationFilter } : {}),
  };
}

// Guards: skip identical queries and ignore out-of-order responses.
let lastQueryKey: string | null = null;
let requestSeq = 0;
let searchTimer: ReturnType<typeof setTimeout> | null = null;

async function load(force = false) {
  const query = buildQuery(first.value, paginatorSize.value);
  const key = JSON.stringify(query);
  if (!force && key === lastQueryKey) return;
  lastQueryKey = key;
  const seq = ++requestSeq;
  loading.value = true;
  error.value = null;
  let headerCount: number | null = null;
  try {
    const res = await Task.readStepTasksStepStepIdTasksGet({
      path: { step_id: props.step.id },
      query,
      onResponse: (context: any) => {
        if (seq !== requestSeq) return; // superseded by a newer request
        const count = context.response.headers.get("x-total-count");
        const parsed = count != null ? parseInt(count) : NaN;
        headerCount = Number.isNaN(parsed) ? null : parsed;
      },
    });
    if (seq !== requestSeq) return;
    tasks.value = (res as TaskListPerStep[]) ?? [];

    // Total matching count — this drives the paginator's page count, so it must
    // follow the active filters. Prefer the server's x-total-count header; when
    // it is missing (e.g. not exposed on filtered requests) derive it from the
    // current page: a page that is not full is the last one, so the total is the
    // offset plus the rows we received. This keeps the page count in sync with
    // the filtered results instead of sticking to a stale value.
    const pageLen = tasks.value.length;
    if (headerCount != null) {
      total.value = headerCount;
    } else if (pageLen < paginatorSize.value) {
      total.value = first.value + pageLen;
    } else {
      total.value = Math.max(total.value, first.value + pageLen);
    }

    // If the current offset is now past the last page (e.g. after a page-size
    // change, filtering or deletion), jump to the nearest valid page.
    const maxFirst =
      total.value > 0
        ? (Math.ceil(total.value / paginatorSize.value) - 1) * paginatorSize.value
        : 0;
    if (first.value > maxFirst) {
      first.value = maxFirst;
      return load(true);
    }
  } catch (err) {
    if (seq !== requestSeq) return;
    error.value = err;
    tasks.value = [];
    $handleApiError(err);
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
}

// Reset to the first page and refetch whenever a filter changes.
function applyFilters() {
  first.value = 0;
  load();
}

// Paginator navigation / rows-per-page change. PrimeVue resets `first` to 0 when
// the page size changes, so switching rows-per-page always lands on the first page.
function onPage(event: { first: number; rows: number }) {
  first.value = event.first;
  paginatorSize.value = event.rows;
  load();
}

// Clear every task filter and refetch the first page.
function clearFilters() {
  if (filters.value.name) filters.value.name.value = null;
  if (filters.value.id) filters.value.id.value = null;
  if (filters.value.status) filters.value.status.value = null;
  if (filters.value.expiration_date) filters.value.expiration_date.value = null;
  applyFilters();
}

// True when at least one task filter is active (drives the reset button color).
const hasActiveFilters = computed(() =>
  Boolean(
    filters.value.name?.value ||
      filters.value.id?.value ||
      filters.value.status?.value ||
      filters.value.expiration_date?.value,
  ),
);

// Status & expiration change -> refetch immediately.
watch(
  () => [filters.value.status?.value, filters.value.expiration_date?.value],
  applyFilters,
);

// Name & ID search -> debounce so we don't fire a request on every keystroke.
watch(
  () => [filters.value.name?.value, filters.value.id?.value],
  () => {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(applyFilters, 350);
  },
);

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});

onMounted(() => {
  load();
  loadStatusOptions();
});

const statusOptions = ref<StatusOption[]>([]);
async function loadStatusOptions() {
  try {
    const all = (await Task.readStepTasksStepStepIdTasksGet({
      path: { step_id: props.step.id },
      query: { skip: 0, limit: 100000 },
    })) as TaskListPerStep[];
    const presentStatuses = new Set((all ?? []).map((task) => task.status));
    statusOptions.value = status_map.filter((s) => presentStatuses.has(s.value));
  } catch (err) {
    console.error("❌ Error loading status options:", err);
  }
}

// ─── Navigation ────────────────────────────────────────────────────────
const navigateToTask = (
  id: number,
  mode: "edit" | "read" = "edit",
  email?: string | null,
) => {
  navigateTo({
    path: localePath(`/tasks/${id}`),
    query: {
      email: email,
      project_id: route.params.id,
      mode: mode,
    },
  });
};

function canTaskBeEdited(task: TaskListPerStep) {
  if (
    task.status === Status.DONE ||
    task.status === Status.SKIPPED ||
    task.status === Status.ARCHIVED
  )
    return false;
  return true;
}

const handleRowClick = (event: { originalEvent: MouseEvent; data: TaskListPerStep }) => {
  if (event.data?.status === Status.DRAFT) return;
  const targetMode = canTaskBeEdited(event.data) ? "edit" : "read";
  navigateToTask(event.data.id, targetMode, userEmail);
};

const consultTask = (annotation_id: number) => {
  navigateToTask(annotation_id, "read");
};

function setNameTooltip(event: MouseEvent, task: TaskListPerStep) {
  const el = event.currentTarget as HTMLElement;
  hoveredTaskId.value = el.scrollWidth > el.clientWidth ? task.id : null;
}

// ─── Task mutations (refetch the current page afterwards) ────────────────
const activateTasks = async (task: TaskListPerStep) => {
  try {
    if (task.status === Status.SKIPPED) {
      await Task.activateTasksTasksActivatePatch({ body: [task.id] });
    } else if (
      task.status === Status.DRAFT ||
      task.status === Status.PENDING
    ) {
      const newStatus =
        task.status === Status.DRAFT ? Status.PENDING : Status.DRAFT;

      await Task.updateTaskStatusTaskTaskIdStatusPost({
        path: { task_id: task.id },
        query: { status: newStatus },
      });
    } else {
      return;
    }

    load(true);
    loadStatusOptions();
  } catch (err) {
    console.error("Error activating task:", err);
    $handleApiError(err);
  }
};

const activateAllTasks = async (activate = true) => {
  // Fetch the full step task set (respecting the current filters) so the bulk
  // action targets every eligible task, not only the visible page.
  const all = (await Task.readStepTasksStepStepIdTasksGet({
    path: { step_id: props.step.id },
    query: buildQuery(0, total.value || 100000),
  })) as TaskListPerStep[];

  const selectedTaskStatus = filters.value?.status?.value ?? null;
  const tasksToUpdate = selectedTaskStatus
    ? all.filter((task) => task.status === selectedTaskStatus)
    : activate
      ? all.filter(
          (task) =>
            task.status === Status.DRAFT || task.status === Status.SKIPPED,
        )
      : all.filter((task) => task.status === Status.PENDING);

  const tasks_id = tasksToUpdate.map((task) => task.id);
  const mutation = activate
    ? Task.activateTasksTasksActivatePatch({ body: tasks_id })
    : Task.updateTasksStatusTasksStatusPost({
        body: tasks_id,
        query: { status: Status.DRAFT },
      });

  mutation
    .then(() => {
      const count = tasks_id.length;
      load(true);
      loadStatusOptions();
      const actionLabel = activate
        ? t("task.activation")
        : t("task.deactivation");
      const tasksLabel = t(`task.${activate ? "activated" : "deactivated"}`, { count });
      const summaryLabel = t("task.eligible", count, { count });
      toast.add({
        severity: "info",
        summary: t("task.actionDoneFor", {
          action: actionLabel,
          summary: summaryLabel,
        }),
        detail: `${tasksLabel} : ${tasks_id.join(" - ")}`,
        life: 4000,
      });
    })
    .catch((err) => {
      console.error("Error activating tasks:", err);
      $handleApiError(err);
    });
};

const deleteModal = reactive<{ visible: boolean; data: any; loading: boolean }>({
  visible: false,
  data: {},
  loading: false,
});

const showDeleteTaskModal = (rowData: TaskListPerStep) => {
  deleteModal.loading = false;
  deleteModal.visible = true;
  deleteModal.data = rowData;
};

const hideDeleteTaskModal = () => {
  deleteModal.visible = false;
  deleteModal.data = {};
};

const deleteTask = (task_id: number) => {
  deleteModal.loading = true;
  Task.deleteTaskTaskTaskIdDelete({ path: { task_id } })
    .then(() => load(true))
    .then(() => loadStatusOptions())
    .then(() => hideDeleteTaskModal());
};

const onExpirationDateChange = async (value: Date, row: any) => {
  const oldValue = row.expiration_date;
  row.expiration_date = value.toISOString().split("T")[0];
  try {
    await Task.updateDataTaskTaskTaskIdPatch({
      path: { task_id: row.id },
      body: { expiration_date: row.expiration_date },
    });
  } catch (err: any) {
    console.error("❌ Error updating expiration date:", err);
    $handleApiError(err);
    row.expiration_date = oldValue;
  }
};

// Allow the parent to force a reload (e.g. after creating tasks)
defineExpose({
  reload: () => {
    load(true);
    loadStatusOptions();
  },
});
</script>

<style>
/* Keep the paginator bar white (full width) regardless of theme surface color. */
.custom-paginator,
.custom-paginator .p-paginator-content {
  background-color: #ffffff !important;
  width: 100%;
}

.custom-paginator .paginator-button {
  height: 24px;
  width: 24px;
  font-size: 14px;
  color: #757575;
  padding: 0 12px;
}

:root.dark .custom-paginator .paginator-button {
  color: var(--grey-200);
}

.custom-paginator .paginator-button:hover {
  background-color: #0c7da2;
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
</style>

<style scoped>
.table-border-left {
  border-left: 8px solid #006180;
}
.overflow-scroll {
  max-height: 500px;
  overflow-y: auto;
  overflow-x: hidden;
}
</style>
