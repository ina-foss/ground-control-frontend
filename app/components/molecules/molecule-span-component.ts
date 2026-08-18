import {defineComponent, inject, createVNode, render } from "vue";
import type { PropType } from "vue";
import { useOptions } from "~/stores/annotation-options";
import _,{pullAt, find}  from 'lodash';
import { Tag } from 'primevue';
import AtomSpanDetail from "~/components/atoms/AtomSpanDetail.vue";
import AtomSpanOption from "~/components/atoms/AtomSpanOption.vue";
import AtomSearch from "~/components/atoms/search/AtomSearch.vue";
import AtomTranscriptionSpan from "../atoms/AtomTranscriptionSpan.vue";
import AtomTaskComment from "../atoms/AtomTaskComment.vue";
import atomVideoOption from '../atoms/atom-video-option.vue';
import AtomSpanForm from '../atoms/spanForm/AtomSpanForm.vue'
import MoleculeSpanControlPanel from './spanControlPanel/MoleculeSpanControlPanel.vue'
import {Status, type SpanSettings} from "~/api/generate";
import { useAnnotationTypeRegistry } from "~/composables/useAnnotationTypeRegistry";
import { usePlayer } from "~/composables/usePlayer";
import type AmaliaPlayerService from "~/services/amalia-player-service";


export default defineComponent({
  name: "MoleculeSpan",
  components: {MoleculeSpanControlPanel, AtomSpanDetail, AtomSpanOption,AtomSearch,AtomTranscriptionSpan, atomVideoOption,AtomTaskComment, AtomSpanForm},
  emits: ['on-segment-click', 'update:spansChanged'],
  props: {
    state: {type: String as PropType<Status>},
    isAnnotationEditable: { type: Boolean, default: true },
    isEvaluatedSpan: { type: Boolean, default: false }
  },
  async setup(props, { emit, expose }) {
    const { isEvaluatedSpan } = props
    const { $application } = useService()
    const { unixToTimestamp } = $application
    const store = useOptions()
    const { options } = storeToRefs(store)
    const {getStepSettings } = storeToRefs(useRefreshStore())

    let $amalia : Promise<AmaliaPlayerService> | AmaliaPlayerService

    const settings = computed<SpanSettings | undefined>(()=>getStepSettings.value)

    const playerTime = ref()
    let intervalCheckTime : NodeJS.Timeout

    const {focusGroup,spanForm, op,spanMenuSelected, spanMenu, spanArray, selectionCallback, onDeleteSpan, loadSpan, saveSpan, contextMenuOptions, mainPluginId, appendAllSpansToDOM, spansChanged, resetSpansChanged,contextMenuReadOptions} = useSpanService()

    const availableContexteMenuOptions = computed(() => {
      return (isAnnotationEditable.value ? contextMenuOptions.value : contextMenuReadOptions.value)
      .filter((option) => {
            return settings.value?.actions?.includes(option.permission)
        })

    })

    onMounted(async()=>{
      $amalia = await usePlayer()
      intervalCheckTime = setInterval(() => {
        playerTime.value = $amalia.callSeek()
      }, 50);
    })

    onUnmounted(()=>{
      clearInterval(intervalCheckTime)
    })

    const {pluginList } = storeToRefs(usePluginStore())
    const moleculeSpanControlPanelRef = ref()


    watch(() => spanArray.value.length, () => {
      emit('update:spansChanged', true)
    })

    const blockArray = ref<HTMLDivElement|null>(null)
    const listSegment = computed(() => blockArray.value?.children)
    const {locals} = inject('span')
    const isAnnotationEditable = inject('isAnnotationEditable')

    const aggregatedLocals = computed(() => {
      const result : any = []
      locals.value.forEach((local: any) => {
        local.sublocalisations?.localisation.forEach((word: any) => {
          result.push(word)
        })

      })
      return result
    })

    const filteredLocal = computed(() => {
      return _.filter(locals.value, (local) => local?.sublocalisations).sort((a,b)=> unixToTimestamp(a?.tcin) - unixToTimestamp(b?.tcin) )
    })

    let doubleClickTimeout : NodeJS.Timeout | null = null

    function handleWordClick (event: {tcin: number | string, event: MouseEvent}){
        if (options.value.ctrlWordClick) {
        emit('on-segment-click', event)
      } else {
        if (doubleClickTimeout) {
          // if the handler is triggered 2 times in less than 500ms
          clearTimeout(doubleClickTimeout); // cancel the timeout
          doubleClickTimeout = null
        } else {
          if (window.getSelection()?.rangeCount) {
            // won't emit if user selected the word
            doubleClickTimeout = setTimeout(() => {
              emit('on-segment-click', event)
              doubleClickTimeout = null
            }, 500);
          }
        }
      }
    }

    const registerAnnotation = useAnnotationTypeRegistry()

    onMounted(async () => {
      await nextTick()
      appendAllSpansToDOM()

    registerAnnotation(
        !isEvaluatedSpan ? 'span':'summary',
        {
          formatForSave: (locals,block,meta) => {
            const patched = _.cloneDeep(block)

            patched.localisation[0].sublocalisations.localisation = saveSpan(locals)

            patched.timeSpent = (patched.timeSpent ?? 0) + meta.timeSpent

            return patched
          }
        }
      )


    })

    expose({listRefs: listSegment })

    await loadSpan(locals)

    return{
      Status,
      aggregatedLocals,
      spanForm,availableContexteMenuOptions,
      contextMenuOptions,
      contextMenuReadOptions,
      spanArray,
      selectionCallback,
      blockArray,
      isAnnotationEditable,
      AtomTranscriptionSpan,
      AtomSearch,
      filteredLocal,
      unixToTimestamp,
      AtomSpanOption,
      AtomSpanDetail,
      onDeleteSpan,
      spanMenuSelected,
      options,
      locals,
      pullAt,
      find,
      spanMenu,
      op,
      mainPluginId,
      pluginList,
      moleculeSpanControlPanelRef,
      focusGroup,
      handleWordClick,
      playerTime,
      isEvaluatedSpan
    }

  }

})



