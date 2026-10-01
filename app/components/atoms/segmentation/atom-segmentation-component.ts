import _, { remove } from 'lodash'
import { defineExpose } from 'vue';
import AtomPluginBlock from '~/components/atoms/plugin/pluginBlock/AtomPluginBlock.vue';
import AtomComment from '~/components/atoms/AtomComment.vue';
import AtomPluginAutocompleteList from "~/components/atoms/AtomPluginAutocompleteList.vue";
import AtomTranscriptionSpan from "~/components/atoms/AtomTranscriptionSpan.vue";
import type {PluginAutocompleteValueDTO} from "~/api/generate"
import {DisplayZone, AnnotationType} from "~/api/generate"
import {parseRgba} from '~/utils/color'

const commentIcon = '/icons/icons-svg/icons-svg/comment-icon.svg';

export default defineComponent({
  name: "AtomSegmentation",
  emits: ['segmentation', 'on-segment-click','activateTopic', 'deactivateTopic','dragging-start','dragging-end','create-span'],
  props: ['phrase', 'topics', 'index', 'topicList', 'segmentationRefs','tcOffset','transcriptions'],
  components: {AtomPluginBlock,AtomPluginAutocompleteList,AtomTranscriptionSpan,AtomComment},
  setup(props, {emit,expose}){

  const { phrase, topics, index, topicList, segmentationRefs,tcOffset, transcriptions} = props
  const { $application } = useService()
  const { userEmail } = useAuth()
  const { options } = storeToRefs(useOptions())
  const { timestampToUnix , unixToTimestamp,extractRGB,  } = $application
  const jumpToTopic = inject('jumpToTopic',null)
  const segment = ref(null)
  const toast = useToast()
  const topicIndex = computed(() => topics[index])
  const iconBool = ref('pi pi-tag')
  const topicText = ref(null)
  const titleContainer = ref(null)
  const editTitle = ref(false)
  iconBool.value = topicIndex.value === 0 ? 'pi pi-bookmark' : ''
  topicText.value = topicIndex.value === 0 ? null : "#" + topicIndex.value
  const editedTitle = ref(null)
  const ruptureTemplate = ref()
  const comment = ref(null)
  const dialogVisible = ref(false);
  const title = computed(()=>{
    if(isTopicFirstSegment.value){
      return editedTitle.value ? editedTitle.value : 'Topic '+ topicIndex.value
    }
    else return null
  })

  const pluginKey = (label: { plugin_id?: number | string }) => `plugin-${label.plugin_id}`
  type pluginValues= Record<string,PluginAutocompleteValueDTO[]>

  /**
  * Object contenant les variables utilisees pour recueuillir les inputs des plugins
  * les proprietes de `pluginValues` sont de la forme "plugin-[pluginId]" et contiennent un tableau de valeurs
  *
  * @example
  * {
  *  'plugin-4' : [
  *   {
  *    extId: "4264545",
  *    id: "HIS",
  *     label: "Histoire",
  *    plugin_id: 4
  *   }
  *  ]
  * }
  **/
  const pluginValues = reactive<pluginValues>({})

  const annotation_type = inject('annotation_type') as AnnotationType
  const autoSummaries = inject('transcriptions')
  const isAnnotationEditable = inject('isAnnotationEditable') && annotation_type.includes('segmentation')

  const showSecondaryButtons = computed(()=>{
    return topicIndex.value != 0 && isAnnotationEditable && annotation_type == AnnotationType.SEGMENTATION
    })

  const isTopicFirstSegment = computed(() => {
    if (topics[index] != undefined) {
      return topics[index] != topics[index - 1]
    }
    else return false
  })

  const computeTopicHeight = async () => {
    if (isTopicFirstSegment.value, titleContainer.value) {
      await nextTick()
      let id = index
      let topicHeight = 0
      do {
        topicHeight += segmentationRefs[id].clientHeight
        id++
      } while (topics[id] == topics[id - 1]);
      titleContainer.value.style.height = topicHeight + 'px'
    }
  }


  /**
   * Annotation detenue par ce topic.
   * Issue de TopicList = source de verite
   */
  const currentTopicAnnotation = computed(() =>
    isTopicFirstSegment.value ? topicList[topicIndex.value]?.labels ?? [] : null
  )

  /**
   * Update de pluginValue basee sur la valeur de topicList[topicIndex]
   */
  watch(currentTopicAnnotation, (annotation) => {
    if (annotation == null) return
    const grouped = _.groupBy(annotation, pluginKey)
    for (const key of Object.keys(pluginValues)) {
      if (!grouped[key]) delete pluginValues[key] // purge des plugins absents du nouveau topic
    }
    for (const key in grouped) {
      pluginValues[key] = grouped[key]
    }
  }, { immediate: true })

  /**
   * Repercussion des nouvelles valeurs de pluginValue dans topicList
   */
  watch(pluginValues, () => {
    if (!isTopicFirstSegment.value) return
    const topic = topicList[topicIndex.value]
    if (!topic) return
    const labels = Object.values(pluginValues).flat()
    if (!_.isEqual(labels, topic.labels)) topic.labels = labels
  }, { deep: true })


  onMounted(()=>{
    watch(()=> isTopicFirstSegment.value,()=>{
      setTimeout(()=>{
          computeTopicHeight()
        },200)
    },{deep:true})

    // Run on chiplist update
    watch(()=>chipList.value,async ()=>{
        await nextTick()
            setTimeout(()=>updateHeaderPadding(),50)
            setTimeout(()=>computeTopicHeight(),50)
    },{deep:true})

    watch(()=>options.number_segment,()=>{
            setTimeout(()=>computeTopicHeight(),200)
    })

    watch(()=>options.timecode_segment,()=>{
            setTimeout(()=>computeTopicHeight(),200)
    })
  })


  onMounted( ()=>{
    watchEffect(()=>{
    })
    watch(()=>editTitle.value,(newValue, oldValue)=>{
      if(isTopicFirstSegment.value && newValue == false ){
        topicList[topicIndex.value].title = editedTitle.value
      }
    })
    watch(()=>isTopicFirstSegment.value,(newValue)=>{
      if(newValue == true){
        editedTitle.value =  topicList[topicIndex.value]?.title
      }
    })
    watch(()=>isTopicFirstSegment.value,()=>{
        setTimeout(()=>computeTopicHeight(),200)
    })
    watch(()=>topicList[topicIndex.value]?.title,(newTitle)=>{
      if(isTopicFirstSegment.value ){
        editedTitle.value = newTitle
      }
    },{immediate: true})


    window.addEventListener('resize', computeTopicHeight,{})

  })

  const topicHeader = ref<HTMLDivElement>()
  const commentWrapper = ref<HTMLDivElement>()
  const firstSegmentPadding = ref<HTMLDivElement>()

  // Vue aplatie en lecture seule de pluginValues — sert uniquement a l'affichage des chips.
  const chipList = computed(() => Object.values(pluginValues).flat())

  function handleRemove(index){
    const target = chipList.value[index]
    if (!target) return
    remove(pluginValues[pluginKey(target)], value => _.isEqual(value, target))
  }

  function startDrag(event: DragEvent) {
    event.stopPropagation()
    const target: HTMLDivElement = event.target as HTMLDivElement
    target.style.opacity = '0.4'
  }

  /**
    * @brief Update padding value of the topic header, in order to keep the text dialogVisible
    * Should run on every visual update (chiplist update, window resize)
    **/
  async function updateHeaderPadding()  {
        if(isTopicFirstSegment.value && firstSegmentPadding.value){
          await nextTick()
          firstSegmentPadding.value.style.paddingBottom = topicHeader.value?.getBoundingClientRect().height-20  +'px'
           if(commentWrapper.value) commentWrapper.value.style.top = topicHeader.value?.getBoundingClientRect().height + 'px'
      }
    }

  function getLiList(element,count) {
    if (element.children.item(1)?.tagName== 'OL') return {list: element.children, deep: count}
    return getLiList(element.parentElement,count+1)
  }

  function getDeepElement(element,deep){
    if(deep==0) return element
    return getDeepElement(element.parentElement, deep-1)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    event.stopPropagation()
    const target: HTMLDivElement = event.target as HTMLDivElement
    const result = getLiList(target,0)
    const listLiElement : HTMLCollection = result.list
    const index = Array.from(listLiElement).filter((el)=>el.type!='button').indexOf(getDeepElement(target,result.deep-1))
    if( index != -1) emit('dragging-end',index)
    isDragOver.value = false
  }

  function toggleComment(event) {
      comment.value.toggle(event)
  }


  function endDrag(event: DragEvent) {
    event.preventDefault()
    event.stopPropagation()
    const target: HTMLDivElement = event.target as HTMLDivElement
    target.style.opacity = '1'
    const result = getLiList(target,0)
    const listLiElement : HTMLCollection = result.list
    const index = Array.from(listLiElement).filter((el)=>el.type!='button').indexOf(getDeepElement(target,result.deep-1))
    emit('dragging-start',index)
  }


  const isDragOver = ref(false)

  function previewDrop(event: DragEvent) {
    event.preventDefault()
    event.stopPropagation()
    isDragOver.value = true
  }

  function handleDragLeave(event: DragEvent) {
    event.preventDefault()
    event.stopPropagation()
    if(segment.value && !segment.value.contains(event.relatedTarget as Node)){
        isDragOver.value = false
    }

  }


  function computeDrag(event: DragEvent) {
    event.preventDefault()
    event.stopPropagation()
  }




  const isTopicsLastSegment = computed(() => {
    if (topics[index + 1] == undefined) return true
    return topics[index] != topics[index + 1]
  })

  function applyHeaderColor(hex) {
    if(topicIndex.value == 0)return 'background-color: #BEBEBE4c;'
        const [r, g, b] = extractRGB(hex);
        return `background-color: rgba(${r},${g},${b}, 0.25);`;
  }

  function dynamicStyle(color) {

    const hexMatch = color?.match(/^#?(([0-9a-fA-F]{2}){3}|([0-9a-fA-F]){3})$/);

    // const hexMatch = color?.match(/^#([0-9A-F]{3}|[0-9A-F]{6})$/);
    if (topics[index] == topics[index - 1] && topics.length !== 0 && topics[index] != undefined) {
      if (hexMatch) {
        const [r, g, b] = extractRGB(color);
        if (index < 2) {
        }
        return `background-color: rgba(${r},${g},${b}, 0.25); margin-top: 0px;  `;
      }
      else {
        return `background-color: ${reduceOpacityOfColor(color, 0.25)}; margin-top: 0px;   `;
      }
    } else {
      if (hexMatch) {
        const [r, g, b] = extractRGB(color);
        return `background-color: rgba(${r},${g},${b}, 0.25);`;
      }
      return {
        margintop: '1.25rem',
        backgroundColor: reduceOpacityOfColor(color, 0.25),
      };
    }
  }
  function reduceOpacityOfColor(rgbaColor, opacity) {
    const [r,g,b,a] = parseRgba(rgbaColor) ?? []
    const newOpacity = Math.max(a - opacity, 0); // Réduire l'opacité sans descendre en dessous de 0
    return `rgba(${r}, ${g}, ${b}, ${newOpacity})`;
  }


  const handleSegmentation = () => {
    emit('segmentation', { index: index })
    iconBool.value = topicIndex.value === 0 ? 'pi pi-bookmark' : ''
    topicText.value = topicIndex.value === 0 ? null : "#" + topicIndex.value
  }


  expose({  id: topicIndex, })


    return {
     findIndex :  _.findIndex,
      computeTopicHeight,
      applyHeaderColor,
      dynamicStyle,
      computeColor,
      startDrag,
      computeDrag,
      previewDrop,
      handleDragLeave,
      handleDrop,
      endDrag,
      handleSegmentation,
      handleRemove,
      isDragOver,
      isTopicFirstSegment,
      isTopicsLastSegment,
      annotation_type,
      firstSegmentPadding,
      editTitle,
      segment,
      editedTitle,
      jumpToTopic,
      isAnnotationEditable,
      autoSummaries,
      commentWrapper,
      phrase,
      toggleComment,
      options,
      topicIndex,
      comment,
      emit,
      topics,
      commentIcon,
      chipList,
      timestampToUnix,
      unixToTimestamp,
      userEmail,
      ruptureTemplate,
      pluginValues,
      titleContainer,
      title,
      toast,
      dialogVisible,
      showSecondaryButtons,
      topicHeader,
    }
  }
})
