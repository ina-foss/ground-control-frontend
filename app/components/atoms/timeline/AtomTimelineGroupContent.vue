<template>
  <div class="flex flex-col gap-3">
  <div class="flex flex-col gap-0 px-1">
    <group-label class="text-lg font-bold leading-tight text-[var(--grey-900)]">
      {{ label }}
    </group-label>

    <div
      v-if="titre_collection_analyse"
      class="text-sm leading-tight text-[var(--subtitle)]"
    >
      {{ titre_collection_analyse }}
    </div>
  </div>

    <div v-if="isVerifiable" class="flex flex-col items-start gap-2">
  <div
    class="flex w-fit flex-row flex-nowrap items-center gap-2 rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-semibold"
    :class="isVerified
      ? 'border-[var(--segment-verified-bg)]/30 bg-[var(--segment-verified-bg)]/10 text-[var(--segment-verified-bg)]'
      : 'border-[var(--extra-5)]/30 bg-[#FFE4B1]/50 text-[var(--extra-5)]'"
  >
    <span
      v-if="isVerified"
      class="flex size-4 shrink-0 items-center justify-center rounded-full bg-[var(--segment-verified-bg)]"
    >
      <i class="pi pi-check !text-[8px] text-white" />
    </span>

    <i v-else class="pi pi-stopwatch text-sm" />

    <span>{{ isVerified ? 'Validée' : 'À traiter' }}</span>
  </div>

  <div
    v-if="isVerified && selectedSegmentNumber != null"
    class="px-1 text-xs text-[var(--text)]"
  >
    Segment #{{ selectedSegmentNumber }} retenu
  </div>
</div>

  </div>
</template>

<script setup lang=ts>
import type { PropType } from 'vue'

defineProps({
  label: {
    type: String,
    required: true
  },
    titre_collection_analyse: {
    type: String,
    default: ''
  },
  isVerifiable: {
    type: Boolean,
    default: false
  },
  isVerified: {
    type: Boolean,
    default: true
  },
  selectedSegmentNumber: {
  type: Number as PropType<number | null>,
    default: null
  }
})



</script>
