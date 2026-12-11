<template>
  <div
    v-if="rolesStatus === 'error' && error"
    class="mx-auto max-w-8xl px-4 xl:px-28 py-6"
  >
    <Message
      severity="error"
      :closable="false"
    >
      {{ $t("admin.roles.error") }}
    </Message>
  </div>

  <div
    class="flex flex-col gap-8 justify-between mx-auto max-w-8xl px-4 xl:px-28 py-6"
  >
    <div class="flex items-center justify-between">
      <h1 class="text-5xl md:text-7xl font-thin text-gray-400">
        {{ $t("admin.roles.title") }}
      </h1>
      <Button
        icon="pi pi-plus"
        :label="$t('admin.roles.createRole')"
        @click="openCreateRoleDialog"
        data-testid="button-create-role"
      />
    </div>
    <div class="flex flex-col gap-6">
      <DataTable
        :value="roles ?? []"
        :loading="isLoadingRoles"
        paginator
        :rows="pageSize"
        :rows-per-page-options="[20, 50, 100]"
        data-testid="roles-table"
        class="p-datatable-sm"
        striped-rows
        responsive-layout="scroll"
      >
        <template #empty>
          <div class="text-center py-4">
            {{ $t("admin.roles.noRoles") }}
          </div>
        </template>
        <Column
          field="name"
          :header="$t('admin.roles.columns.role')"
          sortable
        >
          <template #body="slotProps">
            <span class="font-semibold">{{ slotProps.data.name }}</span>
          </template>
        </Column>
        <Column
          field="description"
          :header="$t('admin.roles.columns.description')"
        >
          <template #body="slotProps">
            <span v-if="describeRole(slotProps.data)">
              {{ describeRole(slotProps.data) }}
            </span>
            <span
              v-else
              class="text-gray-400 italic"
            >
              {{ $t("admin.roles.noDescription") }}
            </span>
          </template>
        </Column>
        <!-- Utilisateurs possédant ce rôle (association calculée côté client
             à partir de la liste des utilisateurs et de leurs rôles). -->
        <Column
          field="users"
          :header="$t('admin.roles.columns.users')"
          header-class="min-w-40"
        >
          <template #body="slotProps">
            <div
              v-if="usersByRole[slotProps.data.name]?.length"
              class="max-w-64 truncate role-users-field"
              v-tooltip="usersByRole[slotProps.data.name].join(', ')"
            >
              {{ usersByRole[slotProps.data.name].join(", ") }}
            </div>
            <span
              v-else
              class="text-gray-400 italic"
            >
              {{ $t("admin.roles.noUser") }}
            </span>
          </template>
        </Column>
        <Column
          :header="$t('admin.roles.columns.actions')"
          style="width: 150px"
        >
          <template #body="slotProps">
            <div class="flex gap-2">
              <Button
                icon="pi pi-pencil"
                variant="text"
                size="small"
                :aria-label="$t('admin.roles.editRole')"
                @click="openEditRoleDialog(slotProps.data)"
                data-testid="button-edit-role"
              />
              <Button
                icon="pi pi-trash"
                variant="text"
                size="small"
                severity="danger"
                :aria-label="$t('admin.roles.deleteRole')"
                @click="openDeleteRoleDialog(slotProps.data)"
                data-testid="button-delete-role"
              />
            </div>
          </template>
        </Column>
      </DataTable>
    </div>
  </div>
  <Dialog
    v-model:visible="roleDialogVisible"
    modal
    :header="
      isEditMode
        ? $t('admin.roles.editRoleTitle')
        : $t('admin.roles.createRoleTitle')
    "
    class="w-full! md:max-w-3xl"
    :style="{ width: '40rem' }"
  >
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-2">
        <label
          for="role-name"
          class="font-semibold"
        >
          {{ $t("admin.roles.nameLabel") }}
          <span class="text-red-500">*</span>
        </label>
        <InputText
          id="role-name"
          v-model="roleForm.name"
          :placeholder="$t('admin.roles.namePlaceholder')"
          data-testid="input-role-name"
        />
      </div>

      <div class="flex flex-col gap-2">
        <label
          for="role-description"
          class="font-semibold"
        >
          {{ $t("admin.roles.descriptionLabel") }}
        </label>
        <Textarea
          id="role-description"
          v-model="roleForm.description"
          :placeholder="$t('admin.roles.descriptionPlaceholder')"
          rows="2"
          data-testid="input-role-description"
        />
        <p class="text-sm text-gray-400">
          {{ $t("admin.roles.descriptionHint") }}
        </p>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <Button
          :label="$t('actions.cancel')"
          severity="secondary"
          @click="roleDialogVisible = false"
          :disabled="saveRoleLoading"
          data-testid="button-cancel-save"
        />
        <Button
          :label="$t('actions.save')"
          @click="saveRole"
          :loading="saveRoleLoading"
          :disabled="!roleForm.name"
          data-testid="button-submit-save"
        />
      </div>
    </template>
  </Dialog>
  <Dialog
    v-model:visible="deleteRoleDialogVisible"
    modal
    :header="$t('admin.roles.deleteRoleTitle')"
    class="w-full! md:max-w-2xl"
    :style="{ width: '30rem' }"
  >
    <div
      v-if="roleToDelete"
      class="flex flex-col gap-4"
    >
      <div class="flex items-center gap-3">
        <i class="pi pi-exclamation-triangle text-4xl text-orange-500" />
        <div class="flex flex-col gap-2">
          <p class="text-base">
            {{
              $t("admin.roles.deleteRoleMessage", { name: roleToDelete.name })
            }}
          </p>
          <p class="text-sm text-red-600 font-semibold">
            {{ $t("admin.roles.deleteRoleWarning") }}
          </p>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <Button
          :label="$t('actions.cancel')"
          severity="secondary"
          @click="deleteRoleDialogVisible = false"
          :disabled="deleteRoleLoading"
          data-testid="button-cancel-delete"
        />
        <Button
          :label="$t('actions.delete')"
          severity="danger"
          icon="pi pi-trash"
          @click="deleteRole"
          :loading="deleteRoleLoading"
          data-testid="button-confirm-delete"
        />
      </div>
    </template>
  </Dialog>
</template>
<script lang="ts" src="./role-administration.component.ts" />
