<template>
  <Toast class="!top-[60px]">
    <!-- `#container` (rather than `#message`) because PrimeVue positions its own close button
         by escaping `.p-toast-message-content` via negative margins — the copy button can't
         share that trick (it'd get clipped by that box's `overflow: hidden`). Taking over the
         whole container lets both buttons sit as plain, evenly-aligned flex siblings instead.
         The outer `.p-toast-message-{severity}` element (and its background/border/text color)
         is still PrimeVue's own, so severity colouring is untouched. -->
    <template #container="{ message, closeCallback }">
      <div class="group flex items-center gap-2 min-w-0 p-toast-message-content" style="align-items: center;">
        <component :is="severityIcon(message.severity)" class="p-toast-message-icon" />
        <div class="p-toast-message-text">
          <span class="p-toast-summary">{{ message.summary }}</span>
          <div v-if="detailText(message.detail)" class="p-toast-detail">{{ detailText(message.detail) }}</div>
        </div>
        <button
          v-if="message.detail?.copy"
          v-tooltip.bottom="copiedId === message.id ? t('error.toast.copied') : t('error.toast.copy')"
          type="button"
          :aria-label="t('error.toast.copy')"
          class="p-toast-close-button shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
          style="position: static; margin: 0;"
          @click="copy(message)"
        >
          <i :class="['p-toast-close-icon pi', copiedId === message.id ? 'pi-check' : 'pi-copy']" />
        </button>
        <button
          v-if="message.closable !== false"
          type="button"
          :aria-label="t('common.close')"
          class="p-toast-close-button shrink-0"
          style="position: static; margin: 0;"
          @click="closeCallback"
        >
          <i class="p-toast-close-icon pi pi-times" />
        </button>
      </div>
    </template>
  </Toast>
</template>

<script lang="ts" src="./atom-api-error-toast-component.ts"></script>
