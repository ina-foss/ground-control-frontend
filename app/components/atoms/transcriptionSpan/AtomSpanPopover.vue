<template>
  <Popover ref="spanTypesPopover"
    class="span-types-popover !rounded-md !border-0 !shadow-[0_8px_16px_0_rgba(0,0,0,0.15)] max-h-[300px] max-w-[400px] overflow-auto "
    >
    <div class="max-w-full flex flex-col gap-4">
      <div :class="{
        'text-lg font-bold !text-grey-900': simpleDisplay || subSpans?.length == 0,
        ' w-fit rounded-sm p-1 max-w-full bg-secondary truncate font-bold border border-subtitle': subSpans.length && !simpleDisplay
        } ">
        {{ (subSpans.length && !simpleDisplay) ? extractTextFromSpanNodes(mainSpan.nodes)  : "Type du span"  }}
      </div>

      <div class="flex flex-col pl-2 gap-3">
        <div
          v-for="item in mainSpan?.plugins?.[mainPluginIndex] ?? []"
          :key="item.id ?? item.ext_id"
          class="flex items-center gap-3 whitespace-nowrap"
        >
          <span
            class="inline-block h-4 w-4 shrink-0"
            :style="{ backgroundColor: getSegmentTypeColor(item) }"
          />

          <span>
            <span class="!text-grey-900 font-bold">
              {{ getSegmentTypeTagLabel(item) }}
            </span>
            - {{ item.label }}
          </span>
        </div>

        <sub-item-wrapper v-if="!simpleDisplay">
          <div v-for="subItem in subSpans" :key="subItem.id">
            <div class="flex flex-col gap-2 ">
              <span class=" w-fit rounded-sm p-1 font-bold  bg-neutral border border-disabled ">
                {{subItem.label}}
              </span>

              <div
                v-for="item in subItem?.plugins?.[mainPluginIndex] ?? []"
                :key="item.id ?? item.ext_id"
                class="flex pl-xs items-center gap-3 whitespace-nowrap"
              >
                <span
                  class="inline-block h-4 w-4 shrink-0"
                  :style="{ backgroundColor: getSegmentTypeColor(item) }"
                />

                <span>
                  <span class="!text-grey-900 font-bold">
                    {{ getSegmentTypeTagLabel(item) }}
                  </span>
                  - {{ item.label }}
                </span>
              </div>
            </div>

          </div>
        </sub-item-wrapper>
      </div>
    </div>
  </Popover>


</template>

<script setup lang="ts">

const {simpleDisplay} = defineProps({
   simpleDisplay: {
    type: Boolean,
    default: ()=> true
  }
})

const {createSpanColorPalette, mainPluginIndex, mainPluginId,spanArray, spanOnlyArray, extractTextFromSpanNodes} = useSpanService()

const spanTypesPopover = ref()

const mainSpan = ref()

const subSpans = ref()


function showSpanPopover(customEvent: CustomEvent){
  const {event,span}:{event:MouseEvent, span:Span} = customEvent.detail

  if(!event) return
  spanTypesPopover.value.show(event)

  mainSpan.value = simpleDisplay ? span : isSpanContained(span,spanOnlyArray).pop()
  if(mainSpan.value) subSpans.value = [span]
  else{
    mainSpan.value = span
    subSpans.value = isSpanContainingSpans(span).map(id=>spanArray.value[id])
  }
}

function hideSpanPopover(customEvent: CustomEvent){
  const {event}:{event:MouseEvent} = customEvent.detail
  mainSpan.value = undefined
  subSpans.value = undefined

  spanTypesPopover.value.hide(event)
}

function getSegmentTypeTagLabel(item){
  return resolveSpanTypeTag(item.label, item.tag_label)
}

function getSegmentTypeColor(item: any): string {

  const color = createSpanColorPalette(
    mainPluginId.value,
    [item],
    1
  )

  return color ?? '#cbd5e1'
}

defineExpose({showSpanPopover,hideSpanPopover})


</script>

<style lang="css" scoped>

:global(.span-types-popover:not(.p-popover-flipped)::after) {
  border-bottom-color: white !important;
}

:global(.span-types-popover:not(.p-popover-flipped)::before) {
  border-bottom-color: transparent !important;
}

:global(.span-types-popover.p-popover-flipped::after) {
  border-top-color: white !important;
}

:global(.span-types-popover.p-popover-flipped::before) {
  border-top-color: transparent !important;
}
</style>

