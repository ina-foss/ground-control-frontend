<template>
  <div class="flex flex-col gap-6">
    <div class="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
      <div class="flex justify-between gap-4">
        <div>
          <label class="text-sm font-semibold text-gray-600 dark:text-gray-300">
            {{ $t("admin.users.columns.email") }}
          </label>
          <p class="text-lg">{{ user.email }}</p>
        </div>
        <div>
          <label class="text-sm font-semibold text-gray-600 dark:text-gray-300">
            {{ $t("admin.users.columns.status") }}
          </label>
          <div class="mt-1">
            <Tag
              :value="
                user.is_active
                  ? $t('admin.users.active')
                  : $t('admin.users.inactive')
              "
              :severity="user.is_active ? 'success' : 'danger'"
            />
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <label for="select-profile" class="text-sm font-semibold text-gray-600 dark:text-gray-300">
            {{ $t("admin.users.profile") }}
          </label>
          <Select
            id="select-profile"
            v-model="selectedProfileKey"
            :options="profileOptions"
            option-label="label"
            option-value="key"
            input-id="select-profile"
            :placeholder="$t('admin.users.profilePlaceholder')"
            class="w-56 profile-select"
            data-testid="select-profile"
          >
            <template #value="{ value, placeholder }">
              <span>{{ profileLabel(value, placeholder) }}</span>
            </template>
          </Select>
        </div>
      </div>
    </div>
    <div class="flex flex-col gap-2">
      <label class="text-sm font-semibold text-gray-600 dark:text-gray-300">
        {{ $t("admin.users.columns.roles") }}
      </label>
      <Listbox
        v-model="selectedRoles"
        :options="availableRoles"
        option-label="name"
        data-key="name"
        multiple
        checkmark
        :meta-key-selection="false"
        filter
        :filter-placeholder="$t('admin.users.selectRolesPlaceholder')"
        scroll-height="24rem"
        class="w-full"
        data-testid="select-roles"
      />
    </div>

    <!-- Actions -->
    <div class="flex justify-end gap-3 pt-4 border-t">
      <Button
        :label="$t('actions.cancel')"
        variant="outlined"
        @click="$emit('close')"
        :disabled="isSaving"
      />
      <Button
        :label="$t('actions.save')"
        @click="saveRoles"
        :loading="isSaving"
        :disabled="isSaving"
        data-testid="button-save-roles"
      />
    </div>
    <Message
      v-if="errorMessage"
      severity="error"
      :closable="true"
      @close="errorMessage = null"
    >
      {{ errorMessage }}
    </Message>
    <Message
      v-if="successMessage"
      severity="success"
      :closable="true"
      @close="successMessage = null"
    >
      {{ successMessage }}
    </Message>
  </div>
</template>
<script lang="ts" src="./user-role-management.component.ts"></script>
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
