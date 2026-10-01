<template>
  <div class=" rounded-lg w-full">
    <Accordion value="0" class="w-full rounded" >
      <AccordionPanel>
        <AccordionHeader class="!bg-white dark:!bg-surface-900 hover:!bg-white dark:hover:!bg-surface-900 rounded !border-t-transparent !border-l-transparent !border-r-transparent">Affichage</AccordionHeader>
        <AccordionContent class="!border-transparent">
          <div class="flex flex-col gap-[10px] text-title ">
            <div v-if="span != undefined" class="flex justify-between items-center self-stretch py-1 ">
              <span>Span</span>
              <ToggleSwitch v-model="span" />
            </div>
            <div v-if="timecode_bloc != undefined" class="flex justify-between items-center self-stretch py-1">
              <span >TC bloc</span>
              <ToggleSwitch v-model="timecode_bloc" :disabled="timecodeDisabled" />
            </div>
            <div class="flex justify-between items-center self-stretch py-1" v-if="timecode_segment != undefined">
              <span >TC segment</span>
              <ToggleSwitch v-model="timecode_segment" />
            </div>
            <div v-if="number_segment != undefined" class="flex justify-between items-center self-stretch py-1">
              <span >Numéro segment</span>
              <ToggleSwitch v-model="number_segment" />
            </div>
            <div  class="flex justify-between items-center self-stretch py-1">
              <span >Derniers Timecodes</span>
              <ToggleSwitch v-model="last_timecodes" />
            </div>
          </div>
        </AccordionContent>
      </AccordionPanel>
    </Accordion>
  </div>
</template>


<script setup lang="ts">

const span = defineModel<boolean | undefined>('span',{default: undefined})
const timecode_bloc = defineModel<boolean | undefined>('timecodeBloc',{default: undefined})
const bloc = defineModel<boolean | undefined>('bloc',{default: undefined})
const timecode_segment = defineModel<boolean | undefined>('timecodeSegment',{default: undefined})
const number_segment = defineModel<boolean | undefined>('number_segment',{default: undefined})
const last_timecodes = defineModel<boolean | undefined>('last_timecodes',{default: undefined})

const timecodeDisabled = ref(false)

let previousTimecode

watch(()=>bloc.value,(value)=>{
  if (!value){
    previousTimecode = markRaw(timecode_bloc.value)
    timecode_bloc.value = false
    timecodeDisabled.value = !timecodeDisabled.value
  }
  else{
    timecode_bloc.value = previousTimecode
    timecodeDisabled.value = !timecodeDisabled.value
  }
},{})

watch(()=>number_segment.value,(value)=>{
  if(value && timecode_segment.value) timecode_segment.value = false
})

watch(()=>timecode_segment.value,(value)=>{
  if(value && number_segment.value) number_segment.value = false
})

</script>
<style>
.p-toggleswitch.p-toggleswitch-checked:hover .p-toggleswitch-slider {
  background-color: #0C7DA2 !important;
}
</style>
