<!--
  Displays detailed information about the selected segment
  in the timeline's side panel.
-->
<template>
  <aside class="flex flex-col gap-md overflow-y-auto rounded-lg border border-secondary bg-surface p-lg">
    <div class="text-[11px] font-bold uppercase tracking-[.06em] text-subtitle">
      {{ t('timeline.details.title') }}
    </div>

    <div v-if="segment" data-test="segment-details" class="flex flex-col gap-sm">
      <div v-if="segment.category" class="flex">
        <Tag data-test="segment-details-category" severity="secondary">
          <span class="size-2 rounded-full" :style="{ backgroundColor: segment.color }" />
          {{ segment.category }}
        </Tag>
      </div>

      <div v-if="segment.is_verified" class="flex gap-2 items-center ">
        <span class="pi pi-check text-white bg-success rounded-full p-1" />
        Vérifié
      </div>

      <div class="text-2xl font-bold leading-6 text-title [text-wrap:pretty]">
        {{ segment.title || t('timeline.details.untitled') }}
      </div>
      <div v-if="segment.row !== segment.category" class="text-[13px] text-subtitle">{{ groupLabel }}</div>

      <dl class="m-0 grid grid-cols-[auto_1fr] gap-x-md gap-y-1 text-[13px] leading-5">
        <template v-for="line in timecodes" :key="line.key">
          <dt class="text-subtitle">{{ t(`timeline.details.${line.key}`) }}</dt>
          <dd :data-test="`segment-details-${line.key}`" class="m-0 tabular-nums">{{ formatTimeDetailed(line.value) }}</dd>
        </template>
      </dl>

      <div class="mt-1 flex flex-wrap justify-end gap-sm">
        <Button
          data-test="segment-details-play"
          :label="t('timeline.details.play')"
          icon="pi pi-play"
          size="small"
          outlined
          @click="emit('play', segment)"
        />
        <Button
          v-if="segment.annotable"
          data-test="segment-details-edit"
          :label="t('actions.annotate')"
          icon="pi pi-pencil"
          size="small"
          @click="emit('edit', segment)"
        />
      </div>

        <div class="text-2xl font-bold leading-6 text-title [text-wrap:pretty]">
        <div v-if="segment.summary " class="pt-4 flex flex-col gap-sm ">
          {{ t('timeline.details.summarySectionTitle') }}
        </div>
          {{segment.summary}}
      </div>
    </div>


    <p v-else data-test="segment-details-empty" class="m-0 text-sm leading-6 text-subtitle">
      {{ t('timeline.details.empty') }}
    </p>
  </aside>
</template>

<script setup lang="ts">
import { formatTimeDetailed } from '~/utils/utils';
import type { SegmentDetails } from '~/utils/vis-timeline/timeline-ui';

const props = defineProps<{ segment: SegmentDetails | null }>()

const emit = defineEmits<{
  play: [segment: SegmentDetails]
  edit: [segment: SegmentDetails]
}>()

const { t } = useI18n()

const groupLabel = computed(()=>{
  if(typeof props.segment?.row == 'string') return props.segment.row
  return props.segment?.row.querySelector('group-label')?.textContent
})

const timecodes = computed(() => props.segment
  ? [
      { key: 'start', value: props.segment.startMs },
      { key: 'end', value: props.segment.endMs },
      { key: 'duration', value: props.segment.durationMs },
    ]
  : [])
</script>
