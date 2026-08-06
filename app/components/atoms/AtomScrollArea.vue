<!--
  Native-CSS replacement for PrimeVue's <ScrollPanel>.

  ScrollPanel drives its custom scrollbars from JS: its `updated()` hook reads
  `this.$el.offsetParent` (a forced style flush) on every re-render until it has
  initialised, and it never initialises while hidden — `offsetParent` is null for
  a `display:none` element. Any ScrollPanel mounted inside a collapsed PrimeVue
  Panel or a `v-show` branch therefore forces a style recalculation on every
  render of its parent, forever. `moveBar()` adds `getComputedStyle` calls and a
  `style.cssText` write (a full declaration-block re-parse) on top.

  Scrollbar styling is a CSS problem now, so none of that machinery is needed.
  Colours reuse PrimeVue's own scrollpanel tokens so this matches the theme and
  follows light/dark automatically.
-->
<template>
  <div class="scroll-area"><slot /></div>
</template>

<style scoped>
.scroll-area {
  overflow: auto;
  scrollbar-width: auto;
  scrollbar-color: var(--p-scrollpanel-bar-background) transparent;
}

/* Chromium < 121, which has no scrollbar-color support */
.scroll-area::-webkit-scrollbar {
  width: 9px;
  height: 9px;
}

.scroll-area::-webkit-scrollbar-track {
  background: transparent;
}

.scroll-area::-webkit-scrollbar-thumb {
  background: var(--p-scrollpanel-bar-background);
  border-radius: var(--p-border-radius-sm);
}
</style>
