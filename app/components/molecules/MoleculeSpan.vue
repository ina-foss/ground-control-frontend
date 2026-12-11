<template>
  <molecule-span-wrapper class="flex h-full w-full">
    <Splitter class="h-full" state-storage='local' state-key="ground-control-span">
      <!-- Splitter sets the panel widths only on mount, so force full width once the control panel is hidden -->
      <SplitterPanel class="bg-secondary" :class="{ '!basis-full': !showControlPanel }" :size="45">
        <div :class="` flex flex-col h-full relative `">
          <div>
            <AtomSearch class='hidden'  :spans="spanArray" />
          </div>
          <div class="grow h-0 flex justify-center relative overflow-visible min-w-0">
            <span v-if="!isAnnotationEditable" class="absolute flex w-full items-center gap-2 justify-center top-[-33.5px]" v-html="useRoute().query.email ? `<p>Tâche annotée par</p><span class='py-1  font-bold rounded-md'>${useRoute().query.email}</span>` : state == Status.DONE ? 'Tâche Terminée ✅ ' : 'Mode Lecture 📖' " ></span>
            <AtomScrollArea class="w-full pr-2">
              <div v-if="options.bloc" ref="blockArray" class="text-sm/4 p-lg bg-grey-150 rounded-md gap-sm flex flex-col w-full max-w-full" >
                <AtomTranscriptionSpan v-for="(local, index) in filteredLocal" :key="index" class="transcript-segment" :segment-index="index" :local="local" :span-ui="settings?.ui" :span-mode="settings?.mode" :player-time="playerTime" :is-evaluated-span="isEvaluatedSpan" @selection="isAnnotationEditable && spanForm.open(selectionCallback($event))" @handle-word-click="handleWordClick({...$event,index})"  />
              </div>
              <div v-else>
                <div
                  v-for="word in aggregatedLocals" :key="word.tcin"  :data-tc="word.tcin" :tcin="unixToTimestamp(word.tcin)"
                  :tcout="unixToTimestamp(word.tcout)" :class="`inline-block  ${find(['.', ','], (char) => char == word.data.text[0]) ? 'pl-0' : 'pl-1'} hover:bg-surface-200`"
                  @mouseup="isAnnotationEditable && selectionCallback">
                    {{ word.data.text[0] }}
                </div>
              </div>
              <AtomSpanForm ref="spanForm" @update:spansChanged="$emit('update:spansChanged', $event)" />
              <ContextMenu  ref="spanMenu" :model="availableContexteMenuOptions"  />
            </AtomScrollArea>
          </div>
        </div>
      </SplitterPanel>
      <SplitterPanel v-if="showControlPanel" class="bg-secondary" :size="55" :min-size="30">
        <div class="flex flex-col items-center w-full h-full gap-10 overflow-hidden ">
                  <Tabs value="span" class="w-full h-full flex flex-col">
                    <TabList  >
                      <Tab value="span">Spans</Tab>
                      <Tab value="parameters">Paramètres</Tab>
                    </TabList>
                    <ScrollPanel class="pr-2 overflow-y-auto overflow-x-hidden max-h-[calc(100vh-170px)]" :dt="{
          barY:{
            style : 'right: -10px;'
            }
        }">
                    <TabPanels class="!bg-secondary  w-full !pl-0 !pb-2 flex-1">
                      <TabPanel v-if="showControlPanel" value="span" class="flex-col flex flex-1 items-center gap-3">
                        <MoleculeSpanControlPanel
                        ref="moleculeSpanControlPanelRef"
                        :is-evaluated-span="isEvaluatedSpan"
                        :is-annotation-editable="isAnnotationEditable"
                        @update:spansChanged="$emit('update:spansChanged', $event)"/>
                      </TabPanel>
              <TabPanel value="parameters" class=" !w-full grid items-center gap-3"   >
                          <option-wrapper class="  grid gap-2" style="grid-template-columns: repeat(auto-fit,minmax(300px,1fr))">
                            <AtomSpanOption v-model:span="options.span"  v-model:timecode-bloc="options.timecode_bloc"   v-model:bloc="options.bloc" v-model:last_timecodes="options.last_timecodes" />
                            <atom-video-option :is-evaluated-span="isEvaluatedSpan"/>
                            <AtomTaskComment />
                        </option-wrapper>
                      </TabPanel>
                    </TabPanels>
                    </ScrollPanel>
                  </Tabs>
        </div>
      </SplitterPanel>
    </Splitter>
  </molecule-span-wrapper>
</template>

<script src="./molecule-span-component.ts" lang="ts">
</script>

<style scoped>
 /* don't render out of viewport div, help on chromium browser to display large transcription */
.transcript-segment {
  content-visibility: auto;
  contain-intrinsic-size: auto 96px;
}
</style>
