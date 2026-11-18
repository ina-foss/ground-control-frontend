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
        <div class="flex flex-wrap items-center gap-sm">
          <!-- <AtomTimelineLegend :entries="legend" /> -->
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
  --gc-timeline-label-width: 140px;
  --gc-timeline-item-height: 26px;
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

.gc-timeline :deep(.vis-item .vis-item-content) {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 var(--space-xs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gc-timeline :deep(.vis-item:hover:not(.vis-selected)) {
  box-shadow: inset 0 0 0 1px var(--segment-border);
}

.gc-timeline :deep(.vis-item.vis-selected) {
  z-index: 2;
  background-color: var(--segment-selected-bg);
  color: var(--segment-selected-text);
  border: none;
  box-shadow: none;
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
</style>
