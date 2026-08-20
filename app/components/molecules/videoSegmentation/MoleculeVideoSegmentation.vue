<template>
  <molecule-video-segmentaion-wrapper class="flex h-full w-full bg-secondary">
    <Skeleton v-if="!player" height="100%" />
    <timeline  id="visualization" />
    <AtomSegmentForm ref="segmentForm" :plugins="currentGroupPlugins" @create:segment="createSegment" />
  </molecule-video-segmentaion-wrapper>
</template>


<script src="./molecule-video-segmentation-component.ts"></script>
<style>
.vis-item.vis-range {
  height: 50px;
}

.vis-vertical-scroll{
  scrollbar-width: auto;
  scrollbar-color: var(--p-scrollpanel-bar-background) transparent;
}

.vis-vertical-scroll::-webkit-scrollbar {
  width: 9px;
  height: 9px;
}

.vis-left.vis-panel.vis-vertical-scroll::-webkit-scrollbar-thumb {
  background: var(--p-scrollpanel-bar-background);
  border-radius: var(--p-border-radius-sm);
}


.resize-tooltip {
    position: absolute;
    z-index: 1000;
    pointer-events: none;
    background-color: #111827;
    border: 1px solid #374151;
    border-radius: 8px;
    padding: 6px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);
}

.resize-tooltip-img {
    display: block;
    width: 160px;
    height: auto;
    border-radius: 4px;
}

.resize-tooltip-tc {
    margin-top: 4px;
    text-align: center;
    color: #ffffff;
    font-family: monospace;
    font-size: 12px;
    font-weight: 600;
}

.resize-tooltip-meta {
    margin-top: 2px;
    display: flex;
    justify-content: space-between;
    gap: 10px;
    color: #9ca3af;
    font-family: monospace;
    font-size: 10px;
}

.resize-tooltip-delta {
    color: #d1d5db;
    font-weight: 600;
}

.resize-tooltip-hint {
    margin-top: 2px;
    text-align: center;
    color: #34d399;
    font-size: 10px;
    font-weight: 600;
    display: none;
}

/* Precision mode (Alt held) */
.resize-tooltip--precise {
    border-color: #34d399;
    box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.5), 0 6px 20px rgba(0, 0, 0, 0.5);
}

.resize-tooltip--precise .resize-tooltip-hint {
    display: block;
}

/* Alignment guide (snap line) */
.snap-guide {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 0;
    border-left: 1px dashed #34d399;
    pointer-events: none;
    z-index: 5;
}

.snap-guide--second {
    border-left-color: #34d399; /* green: whole second */
}

.snap-guide--neighbour {
    border-left-color: #60a5fa; /* blue: neighbour edge */
    border-left-style: solid;
}

.snap-guide--playhead {
    border-left-color: #f87171; /* red: playhead */
    border-left-width: 2px;
}

/* Overlap warning */
.resize-tooltip--overlap {
    border-color: #ef4444;
    box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.6), 0 6px 20px rgba(0, 0, 0, 0.5);
}

.resize-tooltip--overlap .resize-tooltip-tc {
    color: #fca5a5;
}
</style>
