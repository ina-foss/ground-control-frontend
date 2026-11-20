<template>
  <div
    class="mx-auto max-w-8xl px-4 xl:px-28 py-6"
    v-if="listUsersStatus === 'error' && error"
  >
    <Message
      severity="error"
      :closable="false"
    >
      {{ $t("admin.users.error") }}
    </Message>
  </div>

  <div
    class="flex flex-col gap-8 justify-between mx-auto max-w-8xl px-4 xl:px-28 py-6"
    v-else
  >
    <div class="flex items-center justify-between">
      <h1 class="text-5xl md:text-7xl font-thin text-gray-400">
        {{ $t("admin.users.title") }}
      </h1>
      <Button
        icon="pi pi-user-plus"
        :label="$t('admin.users.createUser')"
        @click="openCreateUserDialog"
        data-testid="button-create-user"
      />
    </div>

    <div class="flex flex-col gap-6">
      <div>

        <div
          class="flex flex-col gap-4 p-4 bg-slate-100 dark:bg-surface-800 rounded-lg border border-gray-200"
        >
          <h2 class="text-lg font-semibold">
            {{ $t("admin.users.filters") }}
          </h2>
          <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div class="flex flex-col gap-2">
              <label
                for="filter-email"
                class="text-sm font-medium"
              >
                {{ $t("admin.users.filterByEmail") }}
              </label>
              <InputText
                id="filter-email"
                v-model="filters.email"
                :placeholder="$t('admin.users.emailPlaceholder')"
                @keyup.enter="applyFilters"
                data-testid="filter-email"
              />
            </div>

            <div class="flex flex-col gap-2">
              <label
                for="filter-firstname"
                class="text-sm font-medium"
              >
                {{ $t("admin.users.filterByFirstname") }}
              </label>
              <InputText
                id="filter-firstname"
                v-model="filters.firstname"
                :placeholder="$t('admin.users.firstnamePlaceholder')"
                @keyup.enter="applyFilters"
                data-testid="filter-firstname"
              />
            </div>

            <div class="flex flex-col gap-2">
              <label
                for="filter-lastname"
                class="text-sm font-medium"
              >
                {{ $t("admin.users.filterByLastname") }}
              </label>
              <InputText
                id="filter-lastname"
                v-model="filters.lastname"
                :placeholder="$t('admin.users.lastnamePlaceholder')"
                @keyup.enter="applyFilters"
                data-testid="filter-lastname"
              />
            </div>

            <div class="flex flex-col gap-2">
              <label
                for="filter-profile"
                class="text-sm font-medium"
              >
                {{ $t("admin.users.filterByProfile") }}
              </label>
              <Select
                id="filter-profile"
                v-model="filters.profile"
                :options="profileFilterOptions"
                option-label="label"
                option-value="key"
                show-clear
                :placeholder="$t('admin.users.profilePlaceholder')"
                class="w-full profile-select"
                data-testid="filter-profile"
              />
            </div>
          </div>

          <div class="flex gap-2 justify-end">
            <Button
              :label="$t('admin.users.clearFilters')"
              icon="pi pi-filter-slash"
              severity="secondary"
              @click="clearFilters"
              data-testid="button-clear-filters"
            />
            <Button
              :label="$t('actions.search')"
              icon="pi pi-search"
              @click="applyFilters"
              data-testid="button-apply-filters"
            />
          </div>
        </div>
      </div>
      <DataTable
        :value="filteredUsers"
        :loading="listUsersStatus === 'pending'"
        :rows="pageSize"
        :total-records="totalUsers"
        :lazy="true"
        data-testid="users-table"
        class="p-datatable-sm"
        striped-rows
        responsive-layout="scroll"
        @page="onPageChange($event)"
        @sort="onSort($event)"
        :sort-field="sort_by"
        :sort-order="sort_order === 'asc' ? 1 : -1"
      >
        <template #empty>
          <div class="text-center py-4">
            {{ $t("admin.users.noUsers") }}
          </div>
        </template>

        <Column
          field="email"
          :header="$t('admin.users.columns.email')"
          sortable
        >
          <template #body="slotProps">
            <span class="font-semibold email-field">{{
              slotProps.data.email
            }}</span>
          </template>
        </Column>

        <Column
          field="firstname"
          :header="$t('admin.users.columns.firstname')"
          sortable
        >
          <template #body="slotProps">
            <span class="firstname-field">{{ slotProps.data.firstname }}</span>
          </template>
        </Column>

        <Column
          field="lastname"
          :header="$t('admin.users.columns.lastname')"
          sortable
        >
          <template #body="slotProps">
            <span class="lastname-field">{{ slotProps.data.lastname }}</span>
          </template>
        </Column>

        <Column
          field="is_active"
          :header="$t('admin.users.columns.status')"
          sortable
        >
          <template #body="slotProps">
            <Tag
              :value="
                slotProps.data.is_active
                  ? $t('admin.users.active')
                  : $t('admin.users.inactive')
              "
              :severity="slotProps.data.is_active ? 'success' : 'danger'"
            />
          </template>
        </Column>

        <Column
          field="created_at"
          :header="$t('admin.users.columns.created_at')"
          sortable
        >
          <template #body="slotProps">
            <span>{{
              new Date(slotProps.data.created_at).toLocaleDateString("Fr-fr")
            }}</span>
          </template>
        </Column>

        <!-- "Ajouté par" : le champ `created_by` n'est pas (encore) fourni par
             l'API (UserWithRolesResponse). Colonne non triable, avec repli "—". -->
        <Column
          field="created_by"
          :header="$t('admin.users.columns.created_by')"
        >
          <template #body="slotProps">
            <span v-if="slotProps.data.created_by">
              {{ slotProps.data.created_by }}
            </span>
            <span
              v-else
              class="text-gray-400"
            >—</span>
          </template>
        </Column>

        <Column
          field="last_login_at"
          :header="$t('admin.users.columns.last_login_at')"
          sortable
        >
          <template #body="slotProps">
            <span v-if="slotProps.data.last_login_at">
              {{
                new Date(slotProps.data.last_login_at).toLocaleDateString("Fr-fr")
              }}
            </span>
            <span
              v-else
              class="text-gray-400"
            >—</span>
          </template>
        </Column>

        <!-- Dérivé des rôles côté client (voir matchUserProfile), colonne non triable. -->
        <Column
          field="profile"
          :header="$t('admin.users.columns.profile')"
        >
          <template #body="slotProps">
            <Tag
              :value="$t(getUserProfileLabelKey(userProfileKey(slotProps.data)))"
              :style="getUserProfileColorStyle(userProfileKey(slotProps.data))"
              class="cursor-pointer"
              @click="openProfileDialog(slotProps.data)"
              data-testid="tag-profile"
            />
          </template>
        </Column>

        <!-- Le tri par "roles" n'est pas supporté par l'API (sort_by), colonne non triable. -->
        <Column
          field="roles"
          :header="$t('admin.users.columns.roles')"
        >
          <template #body="slotProps">
            <div class="flex gap-2 items-center">
              <span
                v-if="
                  !slotProps.data.roles || slotProps.data.roles.length === 0
                "
                class="text-gray-400"
              >
                {{ $t("admin.users.noRoles") }}
              </span>
              <span
                v-else
                class="font-medium"
              >
                {{ slotProps.data.roles.length }}
              </span>
            </div>
          </template>
        </Column>
        <Column
          :header="$t('admin.users.columns.actions')"
          style="width: 150px"
        >
          <template #body="slotProps">
            <div class="flex gap-2">
              <Button
                icon="pi pi-user-edit"
                variant="text"
                size="small"
                :aria-label="$t('admin.users.manageRoles')"
                @click="openRoleDialog(slotProps.data)"
                data-testid="button-manage-roles"
              />
              <Button
                icon="pi pi-trash"
                variant="text"
                size="small"
                severity="danger"
                :aria-label="$t('admin.users.deleteUser')"
                @click="openDeleteUserDialog(slotProps.data)"
                data-testid="button-delete-user"
              />
            </div>
          </template>
        </Column>
      </DataTable>
      <Paginator
        :rows="pageSize"
        :total-records="totalUsers"
        :rows-per-page-options="[20, 50, 100]"
        :first="currentPage * pageSize"
        @page="handlePage"
      />
    </div>
  </div>
  <Dialog
    v-model:visible="profileDialogVisible"
    modal
    class="w-full! md:max-w-2xl"
    :style="{ width: '30rem' }"
  >
    <template #header>
      <div class="font-semibold text-3xl">
        {{ $t("admin.users.profileDialogTitle", { name: `${selectedUser?.firstname} ${selectedUser?.lastname}` }) }}
      </div>
    </template>
    <div
      v-if="selectedUser"
      class="flex flex-col gap-3"
    >
      <p
        v-if="selectedUser.roles && selectedUser.roles.length > 0"
        class="font-semibold flex items-center gap-2 flex-wrap"
      >
        <span>{{ $t("admin.users.capabilitiesTitlePrefix") }}</span>
        <Tag
          :value="$t(getUserProfileLabelKey(userProfileKey(selectedUser)))"
          :style="getUserProfileColorStyle(userProfileKey(selectedUser))"
        />
        <span>{{ $t("admin.users.capabilitiesTitleSuffix") }}</span>
      </p>
      <ul class="list-disc list-inside flex flex-col gap-1">
        <li
          v-for="role in selectedUser.roles"
          :key="role.id"
        >
          {{ describeRole(role) }}
        </li>
      </ul>
      <div
        v-if="(!selectedUser.roles || selectedUser.roles.length === 0) && userProfileKey(selectedUser) === 'continuousAnnotator'"
        class="text-gray-400 text-center py-4"
      >
        {{ $t("admin.users.continuousAnnotatorOnlyAnnotates") }}
      </div>
      <div
        v-else-if="!selectedUser.roles || selectedUser.roles.length === 0"
        class="text-gray-400 text-center py-4"
      >
        {{ $t("admin.users.noRolesAssigned") }}
      </div>
    </div>
  </Dialog>
  <Dialog
    v-model:visible="roleDialogVisible"
    modal
    class="w-full! md:max-w-7xl"
    :style="{ width: '40rem' }"
  >
    <template #header>
      <div class="font-semibold text-3xl">
        {{ $t("admin.users.manageRolesFor") }}
        <span class="first-and-last-name-field">
          {{ selectedUser?.firstname }} {{ selectedUser?.lastname }}
        </span>
      </div>
    </template>
    <UserRoleManagement
      v-if="selectedUser"
      :user="selectedUser"
      :available-roles="availableRoles"
      @roles-updated="onRolesUpdated"
      @close="roleDialogVisible = false"
    />
  </Dialog>
  <Dialog
    v-model:visible="createUserDialogVisible"
    modal
    :header="$t('admin.users.createUserTitle')"
    class="w-full! md:max-w-3xl"
    :style="{ width: '40rem' }"
  >
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-2">
        <label
          for="email"
          class="font-semibold"
        >
          {{ $t("admin.users.emailLabel") }}
          <span class="text-red-500">*</span>
        </label>
        <InputText
          id="email"
          v-model="newUser.email"
          type="email"
          :placeholder="$t('admin.users.emailPlaceholder')"
          data-testid="input-email"
        />
      </div>

      <div class="flex flex-col gap-2">
        <label
          for="firstname"
          class="font-semibold"
        >
          {{ $t("admin.users.firstnameLabel") }}
        </label>
        <InputText
          id="firstname"
          v-model="newUser.firstname"
          :placeholder="$t('admin.users.firstnamePlaceholder')"
          data-testid="input-firstname"
        />
      </div>

      <div class="flex flex-col gap-2">
        <label
          for="lastname"
          class="font-semibold"
        >
          {{ $t("admin.users.lastnameLabel") }}
        </label>
        <InputText
          id="lastname"
          v-model="newUser.lastname"
          :placeholder="$t('admin.users.lastnamePlaceholder')"
          data-testid="input-lastname"
        />
      </div>

      <div class="flex flex-col gap-2">
        <label
          for="new-user-profile"
          class="font-semibold"
        >
          {{ $t("admin.users.profile") }}
          <span class="text-red-500">*</span>
        </label>
        <Select
          id="new-user-profile"
          v-model="newUserProfileKey"
          :options="newUserProfileOptions"
          option-label="label"
          option-value="key"
          class="w-full profile-select"
          data-testid="select-new-user-profile"
        />
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <Button
          :label="$t('actions.cancel')"
          severity="secondary"
          @click="createUserDialogVisible = false"
          :disabled="createUserLoading"
          data-testid="button-cancel-create"
        />
        <Button
          :label="$t('actions.save')"
          @click="createUser"
          :loading="createUserLoading"
          :disabled="!newUser.email.trim() || !newUserProfileKey"
          data-testid="button-submit-create"
        />
      </div>
    </template>
  </Dialog>
  <Dialog
    v-model:visible="deleteUserDialogVisible"
    modal
    :header="$t('admin.users.deleteUserTitle')"
    class="w-full! md:max-w-2xl"
    :style="{ width: '30rem' }"
  >
    <div
      v-if="userToDelete"
      class="flex flex-col gap-4"
    >
      <div class="flex items-center gap-3">
        <i class="pi pi-exclamation-triangle text-4xl text-orange-500" />
        <div class="flex flex-col gap-2">
          <p class="text-base">
            {{
              $t("admin.users.deleteUserMessage", {
                name: `${userToDelete.firstname} ${userToDelete.lastname}`,
                email: userToDelete.email,
              })
            }}
          </p>
          <p class="text-sm text-red-600 font-semibold">
            {{ $t("admin.users.deleteUserWarning") }}
          </p>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <Button
          :label="$t('actions.cancel')"
          severity="secondary"
          @click="deleteUserDialogVisible = false"
          :disabled="deleteUserLoading"
          data-testid="button-cancel-delete"
        />
        <Button
          :label="$t('actions.delete')"
          severity="danger"
          icon="pi pi-trash"
          @click="deleteUser"
          :loading="deleteUserLoading"
          data-testid="button-confirm-delete"
        />
      </div>
    </template>
  </Dialog>
</template>
<script lang="ts" src="./user-administration.component.ts"></script>
<style scoped>
.profile-select {
  border-color: var(--link);
}
.profile-select:not(.p-disabled):hover {
  border-color: var(--hover);
}
.profile-select:not(.p-disabled).p-focus {
  border-color: var(--active);
}
</style>
