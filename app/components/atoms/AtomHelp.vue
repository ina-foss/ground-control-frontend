<template>
  <div>
    <div class="fixed bottom-5 right-5 !bg-primary !border-primary text-white rounded-full">
      <Button @click="visibleRight = true" >
        <img style="height:14px;width:14px;filter: invert(1);" :src="helpIcon" alt="help icon" >
      </Button>
    </div>
    <Drawer
v-model:visible="visibleRight" header="Raccourcis clavier" position="right"
      :pt="{
        mask: { class: 'corner-drawer-mask' },
        root: { class: 'corner-drawer-root' }
      } "
             class="shadow-xl rounded-lg border  border-gray-300 dark:border-surface-700 bottom-0 h-fit! max-w-[350px]! w-fit! max-h-[70vh]! "  >

        <ul class="-m-4 my-2">
          <li v-for="(shortcut,index) in shortcutList" :key="index" class="flex justify-between items-center p-2 border-b last:border-b-0">
            <div >
              <span class="block ">{{shortcut.value}}</span>
            </div>
            <div class=" flex shrink-0 flex-col items-end">
              <Button outlined class="ml-3 font-bold" >{{shortcut.key}}</button>
            </div>
          </li>
        </ul>
    </Drawer>

  </div>

</template>

<script setup>

import { ref } from 'vue';

const {t} = useI18n()

const annotation_type = inject('annotation_type')

const helpIcon = '/icons/icons-svg/icons-svg/help-icon.svg';
const visibleRight = ref(false);
let shortcutList = [
  { key: "V", value: t('action.transcription.fw1') },
  { key: "B", value: t('action.transcription.fw5') },
  { key: "N", value: t('action.transcription.fw10') },
  { key: "C", value: t('action.transcription.bw1') },
  { key: "X", value: t('action.transcription.bw5') },
  { key: "W", value: t('action.transcription.bw10') },
  { key: "A", value: t('action.option.blockTc') },
  { key: "Z", value: t('action.option.segmentTc') },
  { key: "E", value: t('action.option.sync') },
  { key: "R", value: t('action.option.segmentNumber') },
  { key: t('keycap.space'), value: t('action.segmentation.break') },
  { key: `Ctrl + ${t('keycap.space')}`, value: t('action.segmentation.breakBefore') }
];

if (annotation_type == 'video-segmentation' ){

  shortcutList = [
    { key: t('keycap.space'), value : t('action.player.playPause') },
    { key: "S",value: t('action.timeline.split') },
    { key: `Ctrl + ${t('keycap.scroll')}`, value: t('action.timeline.zoom') },
    { key: t('keycap.scroll'), value: t('action.timeline.horizontalScroll') }
  ]
}

</script>

<style>

/* The mask is what positions the panel via flexbox.
   position="right" already sets justify-content: flex-end,
   we just add align-items: flex-end to pin it to the bottom too */
.corner-drawer-mask {
  align-items: flex-end !important;
  padding-bottom: 40px;
}

/* Override the default full-height panel with a fixed size + margin
   so it floats like a chat widget instead of touching the screen edges */
.corner-drawer-root {
  margin: 1rem;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

</style>
