<template>
  <Dialog
    :visible="visible"
    modal
    :closable="true"
    class="gc-dialog bg-white dark:bg-surface-900"
    :style="{ width: '30rem' }"
    @update:visible="$emit('update:visible', $event)"
  >
    <template v-if="title" #header>
      <h3 class="text-2xl font-semibold text-gray-800 dark:text-surface-100 leading-tight">
        {{ title }}
      </h3>
    </template>

    <div
      v-if="message || description || $slots.description || $slots.message"
      class="flex items-center gap-4 px-0 pt-2 pb-0 text-sm text-gray-700 dark:text-surface-200"
    >
      <i
        v-if="withExclamation"
        class="pi pi-exclamation-triangle text-red-500 flex-shrink-0"
        style="font-size: 28px"
      />
      <div class="flex-1">
        <div v-if="$slots.message || message" class="ftext-lg font-semibold text-gray-800 dark:text-surface-100 leading-snug">
          <slot name="message">
            {{ message }}
          </slot>
        </div>

        <div
          v-if="$slots.description || description"
          class="mt-4 text-base leading-7 text-gray-600 dark:text-surface-300 whitespace-pre-line"
        >
          <slot name="description">
            {{ description }}
          </slot>
        </div>
      </div>
    </div>

    <div class="flex justify-end gap-2 pt-4 ">
      <Button v-bind="cancelButton" size="small" @click="handleCancel" />
      <Button v-bind="confirmButton" size="small" @click="handleConfirm" />
    </div>
  </Dialog>
</template>

<script src="./molecule-dialog-confirm-component.ts"></script>
<style lang="css">
:deep(.gc-dialog .p-dialog-close-button) {
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  border-radius: 0 !important;
  width: 1.75rem;
  height: 1.75rem;
  color: var(--text-color-secondary);
}

</style>
