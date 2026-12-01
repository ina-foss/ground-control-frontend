<template>
  <transcription-container class="flex flex-col gap-2 w-full min-w-0">
    <div data-ignore-selection class="flex justify-between"
      @mouseup="$emit('selection', {
        event: $event,
        type: 'title' as SpanType,
        segmentIndex
      })"
    >
      <div class="flex gap-3">
        <Tag
          v-if="options.timecode_bloc && local.type != 'global-summary'"
          severity="secondary"
          :value="timestampToUnix(local.tcin)"
          class="w-fit bg-surface-200 cursor-pointer"
          @click="$emit('handleWordClick',{tcin: local.tcin, tcout:local.tcout, event: $event})"
        />
        <AtomSpanPopover v-if="spanUi == SpanUi.NEW && spanMode == SpanMode.MULTI  " ref="atomSegmentPopover" :simple-display="true"/>
        <div
          v-if="local?.label && isEvaluatedSpan"
        >
        <span-transcription-wrapper class="bg-white rounded-md scroll-m-12 flex flex-wrap gap-y-12 w-full max-w-full min-w-0 border-l-inherit py-7 px-2">
          <div
            v-for="word in normalizedLabel.sublocalisations.localisation"
            :key="word.tcin"
            :data-tc="word.tcin"
            :tcin="word.tcin"
            :tcout="word.tcout"
            :class="{'inline-block hover:bg-surface-200 relative whitespace-pre font-bold': true, 'text-active  '
            : playerTime && !isEvaluatedSpan && playerTime > unixToTimestamp(word.tcin)}"
            @drop="handleDrop"
            @dragleave="removeSpanPreview"
            @dragover="addSpanPrewiev"
            @showPopover.capture="atomSpanPopover?.showSpanPopover"
            @hidePopover.capture="atomSpanPopover?.hideSpanPopover"
            @click="$emit('handleWordClick', {
              tcin: word.tcin,
              event: $event,
              tcout: word.tcout
            })"
          >
            {{ word.data.text[0] }}
          </div></span-transcription-wrapper>
      </div>
      </div>

      <div
        v-if="hasSegmentPlugin && local.type != 'global-summary'"
        class="flex items-center"
      >
          <!-- Copy the content of a CustomEvent object -->
        <span
          v-if="segmentSpan"
          @mouseenter="atomSegmentPopover?.showSpanPopover({detail:{event:$event,span:segmentSpan}})"
          @mouseleave="atomSegmentPopover?.hideSpanPopover"
        >
          <Tag
            :value="segmentSpan.plugins?.research_base_item?.length ?? 0"
            class="cursor-pointer !rounded-lg !bg-[var(--info-state)] !text-[var(--text-state)]"

          />
          </span>
        <Button
          icon="pi pi-ellipsis-h"
          text
          rounded
          class="!text-[var(--text-state)]"
          :class="{
            'cursor-not-allowed': route.query.mode == 'read' && !segmentSpan
          }"
          :disabled="route.query.mode == 'read' && !segmentSpan"
          @click="openSegmentForm"
        />
      </div>
    </div>
    <span-transcription-wrapper :class="{'bg-white dark:bg-surface-900 rounded-md scroll-m-12 flex flex-wrap gap-y-6 w-full max-w-full min-w-0 border-l-inherit py-6 px-2': true, ' gap-y-10 py-10': spanUi == SpanUi.NEW }"
        @mouseup="$emit('selection', {
              event: $event,
              type: 'content' as SpanType,
              segmentIndex
            })"
    >
        <AtomSpanPopover v-if="spanUi == SpanUi.NEW && spanMode == SpanMode.MULTI  " ref="atomSpanPopover" :simple-display="false"/>
       <div
        v-for="word in sortedWords"
        :key="word.tcin"
        role="button"
        tabindex="0"
        :data-tc="word.tcin"
        :tcin="unixToTimestamp(word.tcin)"
        :tcout="unixToTimestamp(word.tcout)"
        :class="{' hover:bg-surface-200 relative whitespace-pre inline ': true, 'text-active  '
        : playerTime && !isEvaluatedSpan && playerTime > unixToTimestamp(word.tcin),}"
        @drop="handleDrop"
        @dragleave="removeSpanPreview"
        @dragover="addSpanPrewiev"
        @showPopover.capture="atomSpanPopover?.showSpanPopover"
        @hidePopover.capture="atomSpanPopover?.hideSpanPopover"
        @click="$emit('handleWordClick',{tcin: word.tcin, event: $event, tcout:word.tcout})"
        @keydown="handleWordKeydown($event, word)">
        {{ word.data.text[0] }}
      </div>
      <AtomSpanForm :segmentModal="true" ref="segmentForm"/>
    </span-transcription-wrapper>
  </transcription-container>

</template>

<script setup lang="ts">
import _ from 'lodash'
import { Plugin, useService } from '#imports';
import AtomSpanForm from '~/components/atoms/spanForm/AtomSpanForm.vue'
import { SpanUi } from '~/api/generate';
import type { SpanType } from '~/types/span';
import { resolveSpanTypeTag, SEGMENT_DISPLAY_ZONES } from '~/utils/span'
import AtomSpanPopover from './AtomSpanPopover.vue';

const { local, playerTime, isEvaluatedSpan, segmentIndex, spanUi } = defineProps({
  local: {
    type: Object,
    default : () => {}
  },
  playerTime :{
    type: Number,
    default : () => 0
  },
  spanUi: {
    type: String as PropType<SpanUi>,
    default: () => SpanUi.CLASSIC
  },
  spanMode: {
    type: String as PropType<SpanMode>,
    default: () => SpanMode.MONO
  },
  isEvaluatedSpan: { type: Boolean, default: false },
  segmentIndex: { type: Number, required: true }
})

const {
  handleDrop,
  dragData,
  readPluginValues
} = useSpanService()
const {options} = useOptions()
const route = useRoute();
const { spanArray, segmentForm } = useSpanService()

const atomSpanPopover = ref()
const atomSegmentPopover = ref()

const emit = defineEmits(['handleWordClick','selection'])

/**
 * Keyboard equivalent of the click on a word (Enter / Space).
 **/
function handleWordKeydown(event: KeyboardEvent, word: { tcin: number, tcout: number }) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  emit('handleWordClick', { tcin: word.tcin, event, tcout: word.tcout })
}

let currentSelection : Node[]

const { getPluginList, getAllPluginOptionList } = storeToRefs(usePluginStore())
const researchBaseItemPlugin = computed(() =>
  getPluginList.value.find(
    plugin =>
      readPluginValues(plugin) === 'research_base_item'
      && SEGMENT_DISPLAY_ZONES.includes(plugin.display_zone)
  )
)
const hasSegmentPlugin = getPluginList.value.filter(plugin=>SEGMENT_DISPLAY_ZONES.includes(plugin.display_zone)).length > 0

/**
  * Reccurssive function to find all the nodes between the new wished position of a span border `startNode` and the old position of the same border
  * @param starNode Node or Array of Node that are between the two position
  * @param pin Tells which side of the span is being modified. Either `start` or `end`
  * @param direction Whether the span is being expended or shrinked. Either `expend` or `shrink`
  * @param spanId ID of the span being modified
  **/
function reccWordDiff(startNode: Node | Node[], pin: 'start' | 'end', direction: 'shrink'|'extend',spanId: number) : Node[] {
  const nodes = Array.isArray(startNode) ? startNode : [startNode]
  const currentNode = nodes[nodes.length-1]

  // when extending the end / shrinking the start we walk backwards, otherwise forwards
  const goBackward = (direction == 'extend' && pin == 'end') || (direction == 'shrink' && pin == 'start')

  // find the next node based on parameters
  let nextNode = (goBackward ? currentNode.previousSibling : currentNode.nextSibling) as Element

  // handle being at the end of a segment
  if (nextNode.nodeType == Node.TEXT_NODE ) {
      nextNode = currentNode.parentElement?.parentElement as Element
  }

  // when changing segment, chose either to start with the first word or the last one
  if(currentNode.nodeName == "TRANSCRIPTION-CONTAINER"){
    nextNode = nextNode?.lastChild as Element
    nextNode = (goBackward ? nextNode?.lastElementChild : nextNode?.firstElementChild) as Element
  }

  // stop once the next node has crossed the span border (pin side is irrelevant here)
  const insideSpan = Boolean(nextNode.querySelector(`bg${spanId}`))
  if ((direction == 'extend' && insideSpan) || (direction == 'shrink' && !insideSpan)) {
    return nodes
  }

  // Reccursive call by adding the nextNode in the final array
  return reccWordDiff(nodes.concat([nextNode as Node]) ,pin,direction,spanId)
}

const addSpanPrewiev = (event : DragEvent) =>{
  event.preventDefault()
  if(!dragData.pin_position) return
  let spanUnderCursor = event.target as Element
  const spanId : number = dragData.spanid
  const span = spanArray.value[spanId] as Span
  // make sure to manipulate div which contains the whole word
  while(!spanUnderCursor.getAttribute('data-tc') ) spanUnderCursor = spanUnderCursor.parentNode as Element
  // determine the direction of the border slide
  const direction = spanUnderCursor.querySelector(`bg${spanId}`) ? 'shrink' : 'extend'
  if( // don't show preview if the border are move incorrectly
    ((spanUnderCursor as Node).compareDocumentPosition(span.nodes[span.nodes.length-1]) == Node.DOCUMENT_POSITION_PRECEDING && dragData.pin_position == 'left') ||
    ((spanUnderCursor as Node).compareDocumentPosition(span.nodes[0]) == Node.DOCUMENT_POSITION_FOLLOWING && dragData.pin_position == 'right')
  ) return
  // apply style on all the word between new position and old position
    currentSelection = reccWordDiff(spanUnderCursor,dragData.pin_position == "right" ? "end" : "start", direction,spanId)
    currentSelection
    .filter((element:Node)=>(element as Element).getAttribute('data-tc'))
    .forEach((element:Node)=>(element as Element).classList.add(direction == 'extend' ? 'dragged_outer' : 'dragged_inner'))
}

const removeSpanPreview = () => {
  currentSelection
    .filter((element:Node)=>(element as Element).getAttribute('data-tc'))
    .forEach((element:Node)=>(element as Element).classList.remove('dragged_outer','dragged_inner'))

}

const sortedWords = computed(() =>
  [...(local.sublocalisations?.localisation || [])].sort(
    (wordA, wordB) =>
      unixToTimestamp(wordA?.tcin) -
      unixToTimestamp(wordB?.tcin)
  )
)
const firstTcin = computed(() =>
  sortedWords.value[0]?.tcin
)
const lastTcout = computed(() =>
  sortedWords.value[sortedWords.value.length - 1]?.tcout
)

function getSegmentNodes(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll(`[data-tc]`)
  ).filter((el) => {
    const tcin = Number(el.getAttribute('tcin'))
    return tcin >= Number(local.tcin) && tcin <= Number(local.tcout)
  }) as HTMLElement[]
}


const segmentSpan = computed(() => {
  return spanArray.value?.find((span: any) => {
    return (
      span?.type === 'segment' &&
      span.tcin === firstTcin.value &&
      span.tcout === lastTcout.value
    )
  })
})


const normalizedLabel = computed(()=>
 ({
  data: {
    text: [{ text: local.label || "" }],
  },
  label: local.label || "",
  sublocalisations: {
    localisation: (local.label || "")
      .match(/[\wÀ-ÿ]+(?:['-][\wÀ-ÿ]+)*/g)
      ?.map((word, index, arr) => ({
        data: {
          text: [
            index === 0 || /(^[-']|[-']$)/.test(arr[index - 1])
              ? word
              : ` ${word}`
          ]
        },
        tcin: index+local.label,
        tclevel: local.tclevel,
        tcout: (index + 1)+local.label
      })) || []
  },
  tcin: local.tcin,
  tclevel: local.tclevel,
  tcout: local.tcout,
  type: local.type,
}))

function openSegmentForm(event: MouseEvent) {
  if (!segmentForm.value?.open) return

  const nodes = getSegmentNodes()
  const id = spanArray.value.length

  segmentSpan.value
    ? segmentForm.value.open({ span: segmentSpan.value })
    : segmentForm.value.open({
        span: {
          id,
          tcin: firstTcin.value,
          tcout: lastTcout.value,
          nodes,
          type: 'segment' as SpanType,
          segmentIndex
        },
        event
      })
}
</script>
<style scoped>
  @reference "../../../assets/css/app.css";

  .selected-segment > span-transcription-wrapper {
    @apply border-active border-2
  }

  .dragged_outer{
    background-color: highlight;
    color: white;
  }
  .dragged_inner{
    color: red;
  }
  :deep(.p-button.cursor-not-allowed) {
  cursor: not-allowed;
  }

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
