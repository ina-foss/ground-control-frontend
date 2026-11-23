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
  <span
    v-if="props.segment.content"
    class="gc-segment-content"
  >
    {{ props.segment.content }}
  </span>
  <!-- Full button -->
  <Button :label="props.segment.is_verified ? 'Annuler' : 'Valider'"
    :icon="props.segment.is_verified ? 'pi pi-undo' : 'pi pi-check'" aria-label="Valider" size="small"
    class="gc-validate-full !h-7 shrink-0 !cursor-pointer" @pointerdown.stop @mousedown.stop @touchstart.stop
    @click.stop="emit('validate', props.segment)" 
  />
  <div v-if="timecodes" ref="segmentRoot"
    class="gc-segment-timecodes flex w-full min-w-0 items-center justify-between gap-sm overflow-hidden text-xs  font-normal tabular-nums">
    <div class="flex shrink-0 items-center gap-sm">
      <span class="gc-timecodes-text hidden shrink-0 whitespace-nowrap">
        TC {{ timecodes.start }} – {{ timecodes.end }}
      </span>    
    </div>
    <!-- Compact icon button -->
    <Button :icon="props.segment.is_verified || isCompactHovered ? 'pi pi-check' : 'pi pi-minus'" aria-label="Valider"
      size="small" class="gc-validate-compact hidden !size-5 !min-w-5 !p-0 shrink-0 !cursor-pointer"
      :class="{ 'gc-validate-compact--verified': props.segment.is_verified }" @mouseenter="isCompactHovered = true"
      @mouseleave="isCompactHovered = false" @pointerdown.stop @mousedown.stop @touchstart.stop
      @click.stop="emit('validate', props.segment)" 
    />
  </div>
</template>

<script setup lang="ts">
import { formatTimeDetailed } from '~/utils/utils'
import { toMs } from '~/utils/vis-timeline/video'

const props = defineProps<{
  segment: Segment
  number?: number
}>()

const emit = defineEmits<{
  validate: [segment: Segment]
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

      const tc = segmentRoot.value?.querySelector('.gc-timecodes-text')
      if (!tc) return

      const left = Math.max(
        item.getBoundingClientRect().left,
        viewport.getBoundingClientRect().left
      )

      const right = Math.min(
        item.getBoundingClientRect().right,
        viewport.getBoundingClientRect().right
      )

      segmentRoot.value?.classList.toggle(
        'gc-timecodes-visible',
        tc.getBoundingClientRect().width > 0 &&
        tc.getBoundingClientRect().left >= left &&
        tc.getBoundingClientRect().right <= right
      )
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
</script>
