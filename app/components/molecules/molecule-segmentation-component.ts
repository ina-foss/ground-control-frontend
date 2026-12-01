import { defineComponent } from 'vue';
import { useOptions } from "~/stores/annotation-options";
import AtomSegmentation from "~/components/atoms/segmentation/AtomSegmentation.vue"
import AtomProgressBar from "~/components/atoms/AtomProgressBar.vue";
import AtomSpanOption from "~/components/atoms/AtomSpanOption.vue";
import AtomSpanForm from "~/components/atoms/spanForm/AtomSpanForm.vue";
import AtomTaskComment from '../atoms/AtomTaskComment.vue';
import atomVideoOption from '../atoms/atom-video-option.vue';
import _ from 'lodash'
import AtomTopicList from "~/components/atoms/topicList/AtomTopicList.vue";
import type {SegmentationSettings, Status} from '~/api/generate/';
import AtomHelp from "../atoms/AtomHelp.vue";
import { useAnnotationTypeRegistry } from '~/composables/useAnnotationTypeRegistry';
import { markUnsavedChanges } from '~/utils/unsaved-changes';


export default defineComponent({
  name: 'MoleculeSegmentation',
  components: { AtomTaskComment ,AtomSegmentation, AtomProgressBar, AtomSpanOption, atomVideoOption ,AtomTopicList,AtomHelp, AtomSpanForm},
  emits: { 'on-segment-click' : (payload: {tcin: string|number, tcout: string|number, index:number}) => true  ,segmentation: (payload: {tc: number|string}) => true ,fusion: (payload: {tc:number|string}) => true},
  props: {
    block: {type: Object, default: ()=> {} },
    topics: {type: Array<number>, default: ()=> []},
    locals: {type: Array, default: ()=> []},
    state: {type: String as PropType<Status>},
    tcOffset: {type: Number, default: ()=> 0},
    transcriptions: {type: Array, default: ()=>['test']}
  },
  setup(props, { emit, expose }) {

    const { loadSpan, selectionCallback, spanMenu, contextMenuOptions, spanForm} = useSpanService()
    const { topicList, deleteTopic, createTopic, fusionTopicData, copyTopicData } = useTopicList(true)
    const dragging = reactive<{start: number|null, end: number|null}>({start: null, end:null})
    const segmentationRefs = ref<Array<HTMLDivElement>>([])
    const { options } = storeToRefs(useOptions())
    const { topics, locals } = props
    const { $handleApiError } = useNuxtApp()
    const { block } = toRefs(props)
    const isAnnotationEditable = inject('isAnnotationEditable')
    const {t} = useI18n()

    const player = ref(null)
    const {getStepSettings} = storeToRefs(useRefreshStore())
    // missing on steps created before the setting existed, so shown by default
    const showControlPanel = computed(() => (getStepSettings.value as SegmentationSettings | undefined)?.control_panel !== false)

    onMounted(async()=>{
     player.value = await usePlayer()
    })


    const markAsModified = () => {
      if (unref(isAnnotationEditable) !== false) markUnsavedChanges()
    }

    const handleSegmentation = (event) => {
      if(!isAnnotationEditable) return
      markAsModified()

      const referenceDiv = segmentationRefs.value[event.index] // Get the HTML element of the div where your create/break the topic
      const initialYPosition = referenceDiv.getBoundingClientRect().top // Get the vertical position of this div
      const scrollerHtml = segmentationRefs.value[event.index].parentElement
      let animationFrameId // Identify each animation frame

      const adjustScroll = (repeat?: boolean) =>{
        const newRect = referenceDiv.getBoundingClientRect();
        const newY = newRect.top;
        const scrollOffset = newY - initialYPosition;
        scrollerHtml.scrollBy(0, scrollOffset);
        // Continue the loop
        if(repeat ?? true){ animationFrameId = requestAnimationFrame(adjustScroll) }

      }

      if (topics[event.index] == topics[event.index + 1]) {
        createBreak(event.index)
      }
      else {
        removeBreak(event.index)
      }

      // Start callback loop on each frame
      animationFrameId = requestAnimationFrame(adjustScroll)

      referenceDiv.addEventListener('transitionend', function onTransitionEnd(event) {
          // Filter the animation related to rupture
          // FIX : Change this part.
          if (event.propertyName === 'margin-top' || event.propertyName === 'background-color' || event.propertyName === "border-top-color" ) {
              // Stop the animation loop
              cancelAnimationFrame(animationFrameId);
              // Remove the event listener after it has been triggered
              referenceDiv.removeEventListener('transitionend', onTransitionEnd);
              adjustScroll(false)
          }
      });

    }

    // Overwrites every slot between the two edges with the dragged topic.
    const applyEdgeShift = (start:number, end:number, safeDelete = true) => {

      const [startTc, endTc] = [locals[start]?.tcout, locals[end]?.tcout]
      if(startTc == undefined || endTc == undefined) return

      const currentTopic = topics[start]
      const nextTopic = _.drop(topics).find(topic=>topic != topics[start])

      // use a temporary array to check if the operation is valid before applying it to the main topics array
      const temporaryTopics = _.cloneDeep(topics)

      if (end > start) {
        const extendTopic = temporaryTopics[start!]
        for (let i = start + 1; i <= end; i++) temporaryTopics[i] = extendTopic
      } else {
        const extendTopic = temporaryTopics[start! + 1]
        for (let i = start; i > end; i--) temporaryTopics[i] = extendTopic
      }

      // check if topics still exists
      if( safeDelete && nextTopic && ( !temporaryTopics.includes(currentTopic) || !temporaryTopics.includes(nextTopic))){
          console.warn('moving edge should not delete topic')
          $handleApiError({message:t('segmentation.moveEdges.errors.cannotRemoveTopic'),title:t('error.title.impossibleShift')})

          return
      }

      if(!safeDelete && nextTopic && !temporaryTopics.includes(nextTopic)){
        removeBreak(start,true)
      }
      else if (!safeDelete && !temporaryTopics.includes(currentTopic)){
        removeBreak(start)
      }
      else{
        // apply the new topic array
        topics.splice(0, topics.length, ...temporaryTopics)
        // trigger related callbacks fo potential other components
        emit('fusion',{tc: startTc})
        emit('segmentation',{tc: endTc})
      }

    }

    // Watcher after moving a topic edge
    watchEffect(()=>{
      if(dragging.start == null || dragging.end == null) return

      if(dragging.start == dragging.end) return
      const {start,end} = dragging
      applyEdgeShift(start, end)


        dragging.start = null
        dragging.end = null
    })

    const filteredLocals = computed(() => {
      return _.filter(locals, (local) => local?.sublocalisations)
    })

    const deactivateTopic = ({ index }:{index: number}) => {
      if(!isAnnotationEditable) return
      let currentIndex = index
      const topic = 0
      const previousTopic = topics[currentIndex]
      deleteTopic(previousTopic)
      do {
        topics[currentIndex] = topic
        currentIndex++
      } while (previousTopic == topics[currentIndex])
    }

    const activateTopic = ({ index }:{index: number})=>{
        let currentIndex = index
        const topic = generateTopicNumber()
        createTopic({ id: topic, labels: [] })
        do {
          topics[currentIndex] = topic
          currentIndex++
        }while(topics[currentIndex] == 0 )


    }

    const createBreak = (index: number) => {
      let currentIndex = index
      const topic = generateTopicNumber()
      const topTopic = topics[currentIndex]
      createTopic({ id: topic, labels: [] })
      copyTopicData(topTopic,topic)
      do {
        topics[currentIndex] = topic
        currentIndex--
      } while ((currentIndex >= 0) && (topTopic == topics[currentIndex]))
      emit('segmentation',{tc: locals[index].tcout})
    }

    const removeBreak = (index: number, keepTopTopic = false) : void => {
      let currentIndex = index
      const bottomTopic= topics[currentIndex + 1]
      const topTopic = topics[currentIndex]

      const keptTopic = keepTopTopic ? topTopic : bottomTopic
      const deletedTopic = keepTopTopic ? bottomTopic : topTopic

      fusionTopicData(deletedTopic, keptTopic)
      deleteTopic(deletedTopic)
      do {
        topics[currentIndex] = keptTopic == undefined ? null : keptTopic
        keepTopTopic ? currentIndex++ : currentIndex--
      } while ((currentIndex >= 0 || currentIndex <= topics.length) && (deletedTopic == topics[currentIndex]))
      emit('fusion', { tc: locals[index].tcout });
    }


    const generateTopicNumber = (): number => {
      const result = _.max(topics) + 1 || 1
      return result

    }

    function handleDragStart(event){
       if(isAnnotationEditable.value){
          dragging.start = event
      }
    }

    function handleDragEnd(event){
      if(isAnnotationEditable.value){
        dragging.end = event
      }
    }


    const loadTopics = () => {
      const max = _.maxBy(locals, (local) => local?.data?.topic) // Search for maximum topic number
      locals.forEach((phrase, index) => { // apppend topic number to each segments
        if (![undefined].includes(phrase?.data?.topic)) {
          topics[index] = phrase.data.topic
        }
      })
      if(block.value.topic_metadata ){
        block.value.topic_metadata.forEach((topic ) => {
          topicList.value[topic?.id] = topic
        })
      }
    }

    const handleSegmentClick = (event: {tcin: string|number, tcout: string|number, index:number}) => {
      emit('on-segment-click', event )
    }

    const jumpToTopic = inject('jumpToTopic')

    const segmentationFunction = (block: any) => {
      const locals = block.localisation[0].sublocalisations.localisation
      locals.forEach((phrase, index) => {
        if (![undefined].includes(topics[index])) {
          phrase.data.topic = topics[index]
        }
      })
      block.topic_metadata = topicList.value
      block.localisation[0].sublocalisations.localisation = locals
      return block
    }

    const spans = inject('spans')

    const registerAnnotation = useAnnotationTypeRegistry()

    // started once the topics are loaded, so that only user modifications are tracked
    // (breaks, edge drags, topic activation, titles and labels)
    let stopWatchModifications: (() => void) | undefined
    onBeforeUnmount(() => stopWatchModifications?.())

    onMounted(() => {
      loadTopics()
      loadSpan(spans)
      nextTick(() => {
        stopWatchModifications = watch([() => topics, topicList], markAsModified, { deep: true })
      })

      registerAnnotation(
        'segmentation',
        {
          formatForSave: (_locals,block,{timeSpent}) =>{
            const patched = segmentationFunction(_.cloneDeep(block))

            patched.timeSpent = (patched.timeSpent ?? 0) + timeSpent
            return patched
          }
        })
    })


    expose( {listRefs: segmentationRefs, handleSegmentation })

    return {
      options,
      topicList,
      dragging,
      filteredLocals,
      segmentationRefs,
      isAnnotationEditable,
      applyEdgeShift,
      handleSegmentation,
      handleSegmentClick,
      deactivateTopic,
      activateTopic,
      jumpToTopic,
      spanForm,
      selectionCallback,
      contextMenuOptions,
      spanMenu,
      handleDragStart,
      handleDragEnd,
      player,
      showControlPanel
    }


  }
})
