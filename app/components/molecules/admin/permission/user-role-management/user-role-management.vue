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
        <div class="flex flex-col items-center gap-1">
          <label class="text-sm font-semibold text-gray-600 dark:text-gray-300">
            {{ $t("admin.roles.admin") }}
          </label>
          <Checkbox
            v-model="isAdmin"
            @change="handleAdmin"
            binary
          />
        </div>
      </div>
    </div>
    <div class="flex flex-col gap-2">
      <label class="text-sm font-semibold text-gray-600 dark:text-gray-300">
        {{ $t("admin.users.columns.roles") }}
      </label>
      <MultiSelect
        v-model="selectedRoles"
        :options="availableRoles"
        option-label="name"
        data-key="id"
        filter
        display="chip"
        :placeholder="$t('admin.users.manageRoles')"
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
