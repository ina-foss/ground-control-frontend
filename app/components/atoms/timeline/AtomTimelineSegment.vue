<!--
  Displays timecodes and validation controls
  directly inside a segment on the timeline.
-->

<template>
  <span
    v-if="number"
    class="gc-segment-number"
    :data-segment-id="props.segment.id"
  >
    #{{ number }}
  </span>
  <span v-if="timecodes" class="gc-segment-content">
    IN
    <button
      type="button"
      v-tooltip.bottom="{
        value: t('action.timeline.play_before_tc_in'),
        showDelay: 250
      }"
      class="gc-timecode-link underline cursor-pointer pointer-events-auto rounded-sm px-1 py-0.5 hover:bg-current/15 focus-visible:bg-current/15"
      @pointerdown.stop
      @mousedown.stop
      @touchstart.stop
      @click.stop="handleTimecodeClick('start')"
    >
      {{ timecodes.start }}
    </button>
    – OUT
    <button
      type="button"
      v-tooltip.bottom="{
        value: t('action.timeline.play_before_tc_out'),
        showDelay: 250
      }"
      class="gc-timecode-link underline cursor-pointer pointer-events-auto rounded-sm px-1 py-0.5 hover:bg-current/15 focus-visible:bg-current/15"
      @pointerdown.stop
      @mousedown.stop
      @touchstart.stop
      @click.stop="handleTimecodeClick('end')"
    >
      {{ timecodes.end }}
    </button>
  </span>

  <!-- Full button -->
  <Button v-if="props.isAnnotationEditable" :label="props.segment.is_verified ? 'Annuler' : 'Valider'"
    :icon="props.segment.is_verified ? 'pi pi-undo' : 'pi pi-check'" aria-label="Valider" size="small"
    class="gc-validate-full !h-7 shrink-0 !cursor-pointer" @pointerdown.stop @mousedown.stop @touchstart.stop
    @click.stop="emit('validate', props.segment)" 
  />
  <div v-if="timecodes" ref="segmentRoot"
    class="gc-segment-timecodes flex w-full min-w-0 items-center justify-end gap-sm overflow-hidden text-xs  font-normal tabular-nums">
    
    <!-- Compact icon button -->
    <Button v-if="props.isAnnotationEditable" :icon="props.segment.is_verified || isCompactHovered ? 'pi pi-check' : 'pi pi-minus'" aria-label="Valider"
      size="small" class="gc-validate-compact hidden !size-5 !min-w-5 !p-0 shrink-0 !cursor-pointer"
      :class="{ 'gc-validate-compact--verified': props.segment.is_verified }" @mouseenter="isCompactHovered = true"
      @mouseleave="isCompactHovered = false" @pointerdown.stop @mousedown.stop @touchstart.stop
      @click.stop="emit('validate', props.segment)" 
    />
    <span
      v-else-if="props.segment.is_verified"
      class="gc-validate-compact gc-validate-compact--verified hidden size-5 shrink-0 items-center justify-center rounded-full border border-white bg-[var(--segment-verified-bg)] text-white pointer-events-none"
    >
      <i class="pi pi-check text-white" style="font-size: 10px" />
    </span>
  </div>
</template>

<script setup lang="ts">
import { formatTimeDetailed } from '~/utils/utils'
import { toMs } from '~/utils/vis-timeline/video'

const { t } = useI18n()

const props = defineProps<{
  segment: Segment
  number?: number
  isAnnotationEditable: boolean
}>()

const emit = defineEmits<{
  validate: [segment: Segment]
  'timecode-click': [timecode: number]
}>()

const segmentRoot = ref<HTMLElement | null>(null) 
const isCompactHovered = ref(false)

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
  if (!segmentRoot.value) return

  resizeObserver = new ResizeObserver(([entry]) => {
    if (!entry) return

    const item = segmentRoot.value?.closest('.vis-item') as HTMLElement | null
    const content = item?.querySelector('.vis-item-content') as HTMLElement | null
    const viewport = item?.closest('.vis-panel.vis-center') as HTMLElement | null

    if (!item || !content || !viewport) return

    requestAnimationFrame(() => {
      const visibleRight = Math.min(
        item.getBoundingClientRect().right,
        viewport.getBoundingClientRect().right
      )

      const contentLeft = content.getBoundingClientRect().left

      content.style.width = `${Math.max(0, visibleRight - contentLeft - 8)}px`
    })
  })

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const visItem = segmentRoot.value?.closest('.vis-item')
      if (visItem) resizeObserver?.observe(visItem)
    })
  })

})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})

const timecodes = computed(() => {
  const segment = toMs(props.segment)

  if (!segment) return null

  return {
    start: formatTimeDetailed(segment.start),
    end: formatTimeDetailed(segment.end)
  }
})

const handleTimecodeClick = (boundary: 'start' | 'end') => {
  const segment = toMs(props.segment)

  if (!segment) return

  emit('timecode-click', segment[boundary])
}
</script>
