<template>
  <Toast class="api-toast !top-[60px]">
    <!-- `#container` (rather than `#message`) because PrimeVue positions its own close button
         by escaping `.p-toast-message-content` via negative margins — the copy button can't
         share that trick (it'd get clipped by that box's `overflow: hidden`). Taking over the
         whole container lets both buttons sit as plain, evenly-aligned flex siblings instead.
         The severity colour is carried by the left accent bar (see styles below) and the icon badge. -->
    <template #container="{ message, closeCallback }">
      <div class="flex items-center gap-4 py-4 pl-5 pr-4">
        <span
          class="flex items-center justify-center shrink-0 w-8 h-8 rounded-full text-white"
          :style="{ backgroundColor: severityColor(message.severity) }"
        >
          <i :class="['pi', severityIcon(message.severity)]" style="font-size: 14px;" />
        </span>
        <div class="flex flex-col flex-1 min-w-0">
          <span class="font-bold uppercase text-text">{{ message.summary }}</span>
          <div v-if="detailText(message.detail)" class="text-text">{{ detailText(message.detail) }}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button
            v-if="message.detail?.copy"
            v-tooltip.bottom="copiedId === message.id ? t('error.toast.copied') : t('error.toast.copy')"
            type="button"
            :aria-label="t('error.toast.copy')"
            class="p-toast-close-button"
            style="position: static; margin: 0;"
            @click="copy(message)"
          >
            <i :class="['p-toast-close-icon pi', copiedId === message.id ? 'pi-check' : 'pi-copy']" />
          </button>
          <button
            v-if="message.closable !== false"
            type="button"
            :aria-label="t('common.close')"
            class="p-toast-close-button"
            style="position: static; margin: 0;"
            @click="closeCallback"
          >
            <i class="p-toast-close-icon pi pi-times" />
          </button>
        </div>
      </div>
    </template>
  </Toast>
</template>

<script lang="ts" src="./atom-api-error-toast-component.ts"></script>

<style>
/* Same card for every severity: only the left accent bar and the icon badge carry the colour. */
.api-toast .p-toast-message {
  background: var(--surface-color);
  color: var(--text-color);
  border: none;
  border-left: 6px solid var(--toast-accent, var(--info-state));
  border-radius: var(--radius-sm);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  backdrop-filter: none;
}
.api-toast .p-toast-message-error { --toast-accent: var(--error-state); }
.api-toast .p-toast-message-success { --toast-accent: var(--success-state); }
.api-toast .p-toast-message-warn { --toast-accent: var(--warning-state); }
.api-toast .p-toast-message-info { --toast-accent: var(--info-state); }
</style>
