<template>
  <ul v-if="entries.length" class="m-0 flex list-none flex-wrap items-center gap-sm p-0 text-xs text-subtitle">
    <li v-for="entry in entries" :key="entry.id" data-test="timeline-legend-entry" class="flex items-center gap-1">
      <span class="size-3 flex-none rounded-sm" :style="{ backgroundColor: entry.color }" />
      {{ entry.label }}
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { LegendEntry } from '~/utils/vis-timeline/timeline-ui';

defineProps<{ entries: LegendEntry[] }>()
</script>
