<template>
  <div class=" rounded-lg w-full ">
    <Accordion  value="0" class="w-full !bg-white dark:!bg-surface-900 rounded" >
      <AccordionPanel>
        <AccordionHeader class="!bg-white dark:!bg-surface-900 hover:!bg-white dark:hover:!bg-surface-900 rounded !border-t-transparent !border-l-transparent !border-r-transparent">Synchronisation</AccordionHeader>
        <AccordionContent class="!border-transparent ">
          <div v-if="isEvaluatedSpan" class="flex justify-between items-center self-stretch py-1 ">
            <span>Lancement média</span>
            <SelectButton v-model="options.ctrlWordClick" :options="[{label:'Ctrl + clic', value: true},{label:'Clic', value: false}]" option-label="label" option-value="value" size="small" />
          </div>
          <div v-else class="flex flex-col gap-[10px] text-title">
            <div class="flex justify-between items-center self-stretch py-1 ">
              <span>Player -> transcription</span>
              <ToggleSwitch v-model="options.player" />
            </div>
            <div class="flex justify-between items-center self-stretch py-1 ">
              <span>Transcription -> player</span>
              <ToggleSwitch v-model="options.transcription" />
            </div>
            <div class="flex justify-between items-center self-stretch py-1 ">
              <span>Loop segment</span>
              <ToggleSwitch v-model="options.loop_bloc" />
            </div>
            <div class="flex justify-between items-center self-stretch py-1 ">
              <span>Lancement média</span>
              <SelectButton v-model="options.ctrlWordClick" :options="[{label:'Ctrl + clic', value: true},{label:'Clic', value: false}]" option-label="label" option-value="value" size="small" />
            </div>
            <div class="flex justify-between items-center self-stretch py-1 ">
              <span>Avant le mot cliqué</span>
              <InputNumber v-model="options.jump_before_offset" show-buttons :min="0" style="width: 5.5rem;" suffix="s" fluid />
            </div>
            <div class="flex justify-between items-center self-stretch py-1 ">
              <span>Après le mot cliqué</span>
              <InputNumber v-model="options.jump_after_offset" show-buttons :min="0" style="width: 5.5rem;" suffix="s" fluid :disabled="!options.loop_bloc"  />
            </div>
          </div>
        </AccordionContent>
      </AccordionPanel>
    </Accordion>
  </div>
</template>

<script lang="ts" src="./atom-video-option-component.ts"></script>
