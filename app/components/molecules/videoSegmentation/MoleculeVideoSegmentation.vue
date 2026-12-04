<template>
  <div class="flex h-full w-full gap-md bg-neutral p-md">
    <section class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-secondary bg-surface">
      <header class="flex flex-row-reverse flex-wrap items-center justify-between gap-md border-b border-secondary px-md py-sm">
        <div class="flex items-baseline gap-sm hidden">
          <h2 class="m-0 text-xl font-bold text-title">{{ t('timeline.title') }}</h2>
          <span data-test="timeline-summary" class="text-[13px] text-subtitle">
            {{ t('timeline.summary', { rows: stats.rows, segments: stats.segments }) }}
          </span>
        </div>
        <div class="flex flex-wrap items-center ">
          <!-- <AtomTimelineLegend :entries="legend" /> -->
          <button-wrapper v-if="segmentCurrentlyFocused" class="flex gap-xs">
            <Button
              v-tooltip="{
                value: !segmentCurrentlyFocused.editable.updateTime ? t('action.timeline.ripple_trim_segment.segment_locked') :
                  showSegmentTrimButtonIn ?
                  t('action.timeline.ripple_trim_segment.in.enabled') :
                  t('action.timeline.ripple_trim_segment.in.disabled') ,
                showDelay: 250
              }"
              class="h-[33px]"
              :disabled="!showSegmentTrimButtonIn || !segmentCurrentlyFocused.editable.updateTime"
              :label="t('action.timeline.ripple_trim_segment.in.label')"
              outlined
              icon="pi pi-sign-in"
              @click="VIDEO_SEGMENTATION_KEYBINDS['i']"
            />
            <Button
              v-tooltip="{
                value: !segmentCurrentlyFocused.editable.updateTime ? t('action.timeline.ripple_trim_segment.segment_locked') :
                showSegmentTrimButtonOut ?
                  t('action.timeline.ripple_trim_segment.out.enabled') :
                  t('action.timeline.ripple_trim_segment.out.disabled') ,
                showDelay: 250
              }"
              class="h-[33px]"
              :disabled="!showSegmentTrimButtonOut || !segmentCurrentlyFocused.editable.updateTime"
              :label="t('action.timeline.ripple_trim_segment.out.label')"
              outlined
              icon="pi pi-sign-out"
              @click="VIDEO_SEGMENTATION_KEYBINDS['o']"
            />
          </button-wrapper>
          <Divider v-if="segmentCurrentlyFocused" layout="vertical" />
          <SelectButton
            v-if="verifiableMode"
            v-model="timelineVerifyFilterValue"
            :options="timelineVerifyFilterOptions"
            :allow-empty="false"
            option-label="label"
            option-value="value"
            size="small"
          >
            <template #option="slotProps">
              <div class="flex gap-xs items-center">
                <span
                  v-if="slotProps.option.value === 'verified'"
                    class="flex size-4 shrink-0 items-center justify-center rounded-full bg-[var(--segment-verified-bg)]"
                  >
                  <i class="pi pi-check !text-[8px] text-white" />
                </span>

                <span
                  v-else-if="slotProps.option.icon"
                  :class="`pi ${slotProps.option.icon}`"
                />
                <b>{{ slotProps.option.label }}</b>
                <span :class="{'rounded-full font-bold bg-secondary px-[5px]' : true, '!bg-blue-500':timelineVerifyFilterValue == slotProps.option.value}"> {{ slotProps.option.count }}</span>
              </div>
            </template>
          </SelectButton>

          <Divider layout="vertical"/>

          <Button
            v-if="visibleRowIds.length < rows.length"
            size="small"
            icon="pi pi-refresh"
            severity="secondary"
            text
            outlined
            @click="resetVisibleRows"
          />
          <MultiSelect
            ref="rowsFilter"
            v-model="visibleRowIds"
            data-test="timeline-rows-filter"
            :options="rows"
            option-label="label"
            option-value="id"
            :max-selected-labels="0"
            :selected-items-label="t('timeline.rows.selected', { count: visibleRowIds.length, total: rows.length })"
            :placeholder="t('timeline.rows.none')"
            :filter-placeholder="t('timeline.rows.search')"
            :aria-label="t('timeline.rows.label')"
            :disabled="!ready"
            filter
            size="small"
          />
          <div class="flex hidden items-center gap-1">
            <Button
              v-for="control in zoomControls"
              :key="control.key"
              v-tooltip.bottom="t(`timeline.${control.key}`)"
              :data-test="`timeline-${control.key}`"
              :icon="control.icon"
              :aria-label="t(`timeline.${control.key}`)"
              :disabled="!ready"
              text
              size="small"
              severity="secondary"
              @click="control.action"
            />
          </div>
        </div>
      </header>

      <div class="relative min-h-0 flex-1">
        <Skeleton v-if="!player" class="!absolute inset-0" height="100%" />
        <div id="visualization" class="gc-timeline h-full w-full" />
      </div>
    </section>

    <AtomSegmentDetails
      v-if="showControlPanel"
      class="w-[300px] flex-none"
      :segment="selectedSegment"
      @play="playSegment"
      @edit="editSegment"
    />

    <AtomSegmentForm ref="segmentForm" :zone="DisplayZone.TIMELINE_SEGMENT" :plugins="currentGroupPlugins" @create:segment="createSegment" />
  </div>
</template>


<script src="./molecule-video-segmentation-component.ts"></script>

<!--
  vis-timeline builds its own DOM, hence :deep(). Colours come from the design
  system tokens (theme.css) so light and dark modes follow. A plugin
  `display_config.style` is applied inline by vis-timeline and still wins over
  the default segment colours.
-->
<style scoped>
.gc-timeline {
  --gc-timeline-label-width: 164px;
  --gc-timeline-item-height: 32px;
  --gc-timeline-border: 1px solid var(--secondary-color);
  /* translucent so the time grid stays visible through the striped rows */
  --gc-timeline-row-alt-background: color-mix(in srgb, var(--secondary-color) 50%, transparent);

  font-family: Lato, sans-serif;
  color: var(--text);
}

/* ---- frame & panels ---- */
.gc-timeline :deep(.vis-timeline) {
  border: 0;
}

.gc-timeline :deep(.vis-panel) {
  border-color: var(--secondary-color);
}

/* ---- row labels ---- */
.gc-timeline :deep(.vis-labelset .vis-label) {
  border-bottom: var(--gc-timeline-border);
  background-color: transparent;
  color: var(--text);
}

.gc-timeline :deep(.vis-labelset .vis-label .vis-inner) {
  box-sizing: border-box;
  width: var(--gc-timeline-label-width);
  padding: var(--space-sm);
  font-size: 13px;
  line-height: 20px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gc-timeline :deep(.vis-foreground .vis-group) {
  border-bottom: var(--gc-timeline-border);
}

/* zebra rows: labels and tracks are rendered in the same order, so the stripes line up */
.gc-timeline :deep(.vis-labelset .vis-label:nth-child(even)),
.gc-timeline :deep(.vis-foreground .vis-group:nth-child(even)) {
  background-color: var(--gc-timeline-row-alt-background);
}

.gc-timeline :deep(.vis-labelset .vis-label.selected-group),
.gc-timeline :deep(.vis-foreground .vis-group.selected-group),
.gc-timeline :deep(.vis-labelset .vis-label.hovered-group),
.gc-timeline :deep(.vis-foreground .vis-group.hovered-group) {
  background-color: color-mix(
    in srgb,
    var(--blue-900) 6%,
    var(--surface-color)
  );
}

.gc-timeline :deep(.vis-labelset .vis-label.selected-group) {
  box-shadow: inset 3px 0 var(--blue-900);
}

/* ---- time axis ---- */
.gc-timeline :deep(.vis-time-axis .vis-text) {
  padding-left: 4px;
  color: var(--subtitle);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.gc-timeline :deep(.vis-time-axis .vis-text.vis-major) {
  font-weight: 700;
}

.gc-timeline :deep(.vis-time-axis .vis-grid.vis-minor) {
  border-color: var(--secondary-color);
}

.gc-timeline :deep(.vis-time-axis .vis-grid.vis-major) {
  border-color: var(--disabled);
}

/* ---- segments ---- */
.gc-timeline :deep(.vis-item) {
  border: 1.5px solid var(--segment-border);
  border-radius: 4px;
  background-color: var(--segment-bg);
  color: var(--segment-text);
  font-size: 12px;
  font-weight: 700;
  transition: background-color 0.15s ease;
  cursor: pointer;
}

.gc-timeline :deep(.vis-item.vis-range) {
  height: var(--gc-timeline-item-height);
}

.gc-timeline :deep(.vis-item.vis-range:has(.gc-segment-timecodes)) {
  container-type: inline-size;
}

.gc-timeline :deep(.vis-item .vis-item-content) {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 var(--space-xs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gc-timeline :deep(.vis-item:has(.gc-segment-timecodes) .vis-item-content) {
  width: 100%;
  box-sizing: border-box;
}

.gc-timeline :deep(.vis-item:has(.gc-segment-timecodes) .vis-item-content > div) {
  flex: 1;
  width: 100%;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.gc-timeline :deep(.gc-segment-number) {
  position: absolute;
  top: 2px;
  left: 4px;
  font-size: 10px;
  line-height: 1;
  z-index: 1;
}

.gc-timeline :deep(.gc-segment-content) {
  display: block;
  min-width: 0;
  padding-left: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gc-timeline :deep(.vis-item:has(.gc-segment-timecodes) .vis-item-overflow) {
  z-index: 1;
  pointer-events: none;
}

.gc-timeline :deep(.vis-item:has(.gc-segment-timecodes) .p-button) {
  pointer-events: auto;
}

.gc-timeline :deep(.vis-item:hover:not(.vis-selected)) {
  box-shadow: inset 0 0 0 1px var(--gc-segment-active-bg, var(--segment-border));
}

.gc-timeline :deep(.gc-segment-timecodes) {
  visibility: hidden;
  position: absolute;
  inset: 0;
}

.gc-timeline :deep(.vis-item.vis-selected .gc-segment-timecodes),
.gc-timeline :deep(.vis-item:has(.gc-validate-compact--verified) .gc-segment-timecodes) {
  visibility: visible;
}

.gc-timeline :deep(.vis-item.vis-selected),
.gc-timeline :deep(.vis-item:hover),
.gc-timeline :deep(.vis-group:hover .vis-item:has(.gc-validate-compact--verified)) {
  z-index: 2;
  background-color: var(--segment-selected-bg);
  color: var(--segment-selected-text);
  border: none;
  box-shadow: none;
}

.gc-timeline :deep(.vis-item[style*="--gc-segment-active-bg"]:hover),
.gc-timeline :deep(.vis-item[style*="--gc-segment-active-bg"].vis-selected),
.gc-timeline :deep(.vis-group:hover .vis-item[style*="--gc-segment-active-bg"]:has(.gc-validate-compact--verified)) {
  --gc-segment-hover-bg: var(--gc-segment-active-bg);
}

@container (max-width: 320px) {
  .gc-timeline :deep(.gc-segment-timecodes .p-button-label) {
    display: none;
  }
}

.gc-timeline :deep(.gc-validate-full.p-button) {
  background-color: color-mix(in srgb, var(--segment-selected-bg) 12%, white);
  color: var(--segment-selected-bg);
  border: 2px solid white;
  border-radius: 9999px;
}

.gc-timeline :deep(.gc-validate-full.p-button .p-button-label),
.gc-timeline :deep(.gc-validate-full.p-button .p-button-icon) {
  color: var(--purple-900);
}

.gc-timeline :deep(.gc-validate-full) {
  display: none;
}

@container (min-width: 520px) {
  .gc-timeline :deep(.vis-item.vis-selected:hover .gc-validate-full) {
    display: inline-flex;
  }
}

.gc-timeline :deep(.vis-item.vis-selected .gc-validate-compact) {
  display: inline-flex;
}

.gc-timeline :deep(.vis-item:not(.vis-selected) .gc-validate-compact--verified) {
  display: inline-flex;
  visibility: visible;
  pointer-events: none;
}

.gc-timeline :deep(.gc-validate-compact.p-button) {
  background-color: color-mix(in srgb, var(--segment-selected-bg) 12%, white);
  border: 1px solid white;
  border-radius: 50%;
  color: var(--purple-900);
}

.gc-timeline :deep(.gc-validate-compact.p-button .p-button-icon) {
  color: var(--purple-900);
  font-size: 10px;
  line-height: 1;
}

.gc-timeline :deep(.gc-validate-compact--verified.p-button) {
  background-color:   var(--segment-verified-bg);
  border: 1px solid white;
}

.gc-timeline :deep(.gc-validate-compact--verified.p-button .p-button-icon) {
  color: white;
}

@container (max-width: 80px) {
  .gc-timeline :deep(.vis-item.vis-selected .vis-item-content),
  .gc-timeline :deep(.vis-item.vis-selected .vis-item-overflow),
  .gc-timeline :deep(.vis-item.vis-selected .gc-segment-timecodes),
  .gc-timeline :deep(.vis-item:has(.gc-validate-compact--verified) .vis-item-content),
  .gc-timeline :deep(.vis-item:has(.gc-validate-compact--verified) .vis-item-overflow),
  .gc-timeline :deep(.vis-item:has(.gc-validate-compact--verified) .gc-segment-timecodes) {
    overflow: visible;
  }

  .gc-timeline :deep(.vis-item.vis-selected .vis-item-content),
  .gc-timeline :deep(.vis-item.vis-selected .gc-segment-timecodes) {
    position: static;
  }

  .gc-timeline :deep(.vis-item.vis-selected .gc-segment-timecodes > div:first-child) {
    display: none;
  }

  .gc-timeline :deep(.vis-item.vis-selected .gc-validate-compact),
  .gc-timeline :deep(.vis-item .gc-validate-compact--verified) {
    position: absolute;
    left: calc(100% + 10px);
    top: 50%;
    transform: translateY(-50%);
    z-index: 3;
    border: 1px solid var(--purple-900);
  }

  .gc-timeline :deep(.vis-item.vis-selected .vis-delete) {
    right: -44px;
  }
}

/* ---- playhead (custom time added by VideoSync) ---- */
.gc-timeline :deep(.vis-custom-time.playhead) {
  width: 2px;
  background-color: var(--accent-color);
}

/* ---- scrollbars ---- */
.gc-timeline :deep(.vis-vertical-scroll) {
  scrollbar-width: auto;
  scrollbar-color: var(--p-scrollpanel-bar-background) transparent;
}

.gc-timeline :deep(.vis-vertical-scroll::-webkit-scrollbar) {
  width: 9px;
  height: 9px;
}

.gc-timeline :deep(.vis-left.vis-panel.vis-vertical-scroll::-webkit-scrollbar-thumb) {
  background: var(--p-scrollpanel-bar-background);
  border-radius: var(--radius-sm);
}

:global(.vis-tooltip) {
  pointer-events: none;
}

:global(body:has(.resize-tooltip[style*="display: block"]) .vis-tooltip) {
  opacity: 0;
}

:global(body:has(.gc-timeline .gc-validate-compact:hover, .gc-timeline .gc-validate-full:hover) .vis-tooltip) {
  opacity: 0;
}
</style>

<style>
/* Tooltip vis-timeline */
.vis-tooltip {
  background: var(--grey-500) !important;
  color: white !important;
  border: none !important;
  border-radius: var(--radius-sm) !important;
  padding: 6px 10px !important;
  max-width: 360px;
  white-space: normal !important;
  overflow-wrap: anywhere;
  box-sizing: border-box;
  font-size: 12px !important;
  font-weight: normal;
  line-height: 1.3;
  box-shadow: 0 4px 12px rgb(0 0 0 / 15%);
}

</style>
