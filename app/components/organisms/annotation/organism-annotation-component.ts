import { useAuth } from "~/stores/auth"
import MoleculeAnnotationLeftPanel from "~/components/molecules/MoleculeAnnotationLeftPanel.vue";
import MoleculeSpan from "~/components/molecules/MoleculeSpan.vue";
import MoleculeSegmentation from "~/components/molecules/MoleculeSegmentation.vue";
import MoleculeTranscription from "~/components/molecules/MoleculeTranscription.vue";
import _,{sortBy} from 'lodash';
import { useService, useI18n } from "#imports";
import MoleculeTabs from "~/components/molecules/MoleculeTabs.vue";
import {useTcOffset} from "~/composables/useTcOffset";
import useTimeline from "~/composables/useTimeline";
import AtomSearch from "~/components/atoms/search/AtomSearch.vue";
import SpanSkeleton from "~/components/molecules/SpanSkeleton.vue";
import MoleculeDialogConfirm from "~/components/molecules/moleculeDialogConfirm/MoleculeDialogConfirm.vue";
import MoleculeVideoSegmentation from "~/components/molecules/videoSegmentation/MoleculeVideoSegmentation.vue"
import AmaliaPlayerService from "~/services/amalia-player-service";
import {resetPlayer} from "~/composables/usePlayer";
import AtomPophover from "~/components/atoms/pophover/AtomPophover.vue";
import { nextTick } from 'vue'
import {SegmentNotFoundError} from '~/utils/errors/errors'
import {scrollSegmentIntoView} from '~/utils/scroll'
import {markUnsavedChanges} from '~/utils/unsaved-changes'
import {isAdminOrSuperAdminProfile} from '~/helpers/userProfiles'

export default defineComponent({
  name: "OrganismAnnotation",
  components:{
      AtomPophover,
    MoleculeAnnotationLeftPanel,
    MoleculeSpan,
    MoleculeSegmentation,
    MoleculeTabs,
    AtomSearch,
    MoleculeTranscription,
    SpanSkeleton,
    MoleculeDialogConfirm,
    MoleculeVideoSegmentation
  },
  props: {
    data: {
      type: Object,
      default: () => {}
    },
    annotationsIn: {
      type: Array,
      default: () => []
    },
    annotationsOut: {
      type: Array,
      default: () => []
    },
    allFetched: {
      type: Boolean,
    },
  },
  emits: [ 'submit-annotation', 'finish-annotation', 'skip-annotation' ],
  setup(props, {emit}) {
    const transcriptionContainer = ref<HTMLElement | null>(null)
    const { data, annotationsIn, annotationsOut, allFetched } = toRefs(props)
    const spanService = useSpanService(true)
    const { t } = useI18n()
    const authStore = useAuth()
    const optionStore = useOptions()
    const { options } = storeToRefs(optionStore)
    let $amalia : AmaliaPlayerService | undefined
    const {$application} = useService()
    const {addTimecodeHistory} = useTimecodeHistory()
    const{setTcOffset}= useTcOffset()
    const refresh = useRefreshStore()
    const { getParameters } = storeToRefs(refresh)
    const hasAnnotationBeenEdited = ref(false)
    const spansSignature = computed(() =>
      JSON.stringify(spanService.spanArray.value, (key, value) =>
        key === 'nodes' || key === 'text' ? undefined : value,
      ),
    )
    let savedSpansSignature: string | null = null
    watch(spansSignature, (signature) => {
      if (savedSpansSignature === null) return
      if (signature !== savedSpansSignature) {
        hasAnnotationBeenEdited.value = true
        markAsModified()
      }
    })
    const tabsRef = ref()
    const abondanDialog = ref(false)
    const finishDialog = ref(false)
    const isPlaying  = ref(false)
    const currentTime = ref(0);
    const moleculeAnnotationRef = ref()
    const { pluginList } = storeToRefs(usePluginStore())
    const isPlayerFocused = ref(false)
    const { getPluginList} = storeToRefs(usePluginStore())
    const handleFocusElement = ({ div }:{div: HTMLDivElement}) => {
        const index = _.findIndex(moleculeAnnotationRef.value.listRefs,(el)=> el == div)
        index != -1 ? scrollToSegment({bestIndex: index}) : scrollSegmentIntoView(div)
    }
    const handleSelection = () => {
      getSelectedSegment()?.classList?.remove('selected-segment')
    }
    const listRefs = computed(()=>{
        return _.uniq(moleculeAnnotationRef.value?.listRefs)
    });

    const isAdminOrSuperAdmin = computed(() => {
      return isAdminOrSuperAdminProfile((role) => $application.hasRole(role))
    });
    const colors = ref(['#BEBEBE'])
    const topics = ref([])
    const videoSrc = ref(annotationsIn.value?.[0]?.result.asset.url)
    const media_type = ref(annotationsIn.value?.[0]?.result.asset.media_type)
    const moleculeAnnotationLeftPanelRef= ref()
    const { userEmail } = storeToRefs(authStore)
    const annotationStatus = Status.DONE
    const config = ref(null)
    const route = useRoute();
    let bestIndex = 0
    const annotationInfo = computed< {index: number, id: number} | null>(() => {
      if (!allFetched.value) return null;
      return annotationsOut.value.reduce<{index: number, id: number} | null>((info, annotation, index) => {
        if (annotation.user_email == userEmail.value || annotation.user_email == route.query.email) {
          return { index, id: annotation.id };
        }
        return info;
      }, null);
    });

    const forbiddenStatuses = [
     Status.ARCHIVED,
     Status.SKIPPED
    ]

    function getMetadataBlock(result: any,type: string){
      if( !Array.isArray(result.data)) return result.data.type != type ? null : result.data
      if( result.data.length == 1) return result.data[0].type != type ? null : result.data[0]
      return result.data.find(block => block.type == type) ?? null
    }

    function restoreTimelineStyles(block: any, original: any) {
      if (!block || !original || block === original) return block

      const styles = new Map<string, string>()

      for (const segment of original.localisation?.[0]?.sublocalisations?.localisation ?? []) {
        const data = segment.data
        if (data?.style && data.inlineOrder != null) {
          styles.set(`${data.group}:${data.inlineOrder}`, data.style)
        }
      }

      const restored = _.cloneDeep(block)

      for (const segment of restored.localisation?.[0]?.sublocalisations?.localisation ?? []) {
        const data = segment.data
        if (data && !data.style) {
          const style = styles.get(`${data.group}:${data.inlineOrder}`)
          if (style) data.style = style
        }
      }

      return restored
    }

    const allow_skip = computed(() => getParameters.value.allow_skip && !forbiddenStatuses.includes(data.value.status) && annotationsOut.value?.[0]?.annotation_status != Status.DONE)
    const isTaskFinished = computed(() => forbiddenStatuses.includes(data.value.status) || annotationsOut.value?.[0]?.annotation_status == Status.DONE)
    const isAnnotationEditable = computed(()=> route.query.mode == 'edit' && !isTaskFinished.value)

    // `mode=edit` can linger in the URL for a task that's already finished —
    // e.g. a stale "next task to annotate" pointer, or revisiting a task that
    // was completed elsewhere. Editing itself is already blocked by
    // `isAnnotationEditable`, but scrub the query param too so the URL
    // doesn't keep advertising an edit mode that no longer applies.
    watch(isTaskFinished, (finished) => {
      if (finished && route.query.mode === 'edit') {
        navigateTo({ path: route.path, query: { ...route.query, mode: 'read' } }, { replace: true })
      }
    }, { immediate: true })

    const annotation_type = data.value.step.annotation_type

    const typeBlock = computed(() =>
      annotation_type === "span" &&
      annotationsIn.value?.[0]?.result?.data?.length === 2
        ? "summary"
        : "transcription"
    )
    const amaliaTranscriptionData = computed(() => {
      const result = annotationsIn.value?.[0]?.result;
      if (!result?.data) return null;
      if (annotation_type === "span" && result.data.length !== 1) {
        return result.data[1];
      }
      return null;
    });

    const isEvaluatedSpan = computed(() => {
      return Boolean(amaliaTranscriptionData.value);
    });

    const userAnnotations = computed(() => { // return array of users annotations
      let response = []
      if (allFetched.value && annotationInfo.value != null) {
        const annotation = annotationsOut.value[annotationInfo.value.index];

        if (getMetadataBlock(result.value, typeBlock.value).localisation?.[0]?.sublocalisations?.localisation) {
          response = [...getMetadataBlock(result.value, typeBlock.value).localisation[0].sublocalisations.localisation].filter(el=>el?.data);
        }  }
      return response
    })

    const spans = computed(()=>{
      let response = []
      if (allFetched.value && annotationInfo.value != null) {

        if (getMetadataBlock(result.value, typeBlock.value).localisation?.[0]?.sublocalisations?.localisation) {
          response = [...getMetadataBlock(result.value, typeBlock.value).localisation[0].sublocalisations.localisation].filter(el=>!el?.data);
        }  }
      return response
    })

    function normalizeAndSplit(obj,label) {
      const words = obj.data.text[0].split(" ");
      return {
        data: {
          text: [{"text": obj.data.text[0]}],
        },
        label,
        sublocalisations: {
          localisation: words.map((word, index) => ({
            data: {
              text: [
                index === 0 || /(^[-']|[-']$)/.test(words[index - 1])
                  ? word
                  : ` ${word}`
              ]
            },
            tcin: (index + 1)/obj.data.text[0].length,
            tclevel: obj.tclevel,
            tcout: (index + 2)/obj.data.text[0].length
          }))
        },
        tcin: obj.tcin,
        tclevel: obj.tclevel,
        tcout: obj.tcout,
        type: obj.type,
      };
    }
    const locals = computed(() => {
      if (!allFetched.value) return []
      const block = getMetadataBlock(result.value, typeBlock.value)
      const globalSummaryTiltle = annotationsIn.value?.[0]?.result?.data.find((obj) => obj.type == typeBlock.value )?.metadata?.task_request_data?.title
      const globalSummary = block?.localisation?.[0]?.data?.text[0] && block?.localisation?.[0]?.type == "global-summary"
        ? [normalizeAndSplit(block?.localisation?.[0],globalSummaryTiltle||block?.label||"")]
        : []

      const subLocs = _.sortBy(
        block?.localisation?.[0]?.sublocalisations?.localisation || [],
        el => unixToTimestamp(el?.tcin)
      ).filter(e => e != null)

      return [...globalSummary, ...subLocs]
    })

    const result = computed(() => {
      if(allFetched.value) {
      return (annotationInfo.value == null)
        ? annotationsIn.value[0]?.result
        : annotationsOut.value[annotationInfo.value.index]?.result
      }
      return {}
    })

  const pureTranscriptions = computed(()=>{
      const block = getMetadataBlock(result.value, typeBlock.value)
      if(!block) return null
      const transcriptions = block.localisation[0].sublocalisations.localisation
      const pureTranscription = sortBy(transcriptions.filter(el=> el?.data),(el)=>unixToTimestamp(el.tcin))
      return pureTranscription
  })


  const transcriptions = computed(() => { // format array to have all transcription version in the same array element
    const res = []
    if (allFetched.value) {
      if(annotation_type == 'transcription'){
        annotationsIn.value[0].result.data.localisation[0].sublocalisations.localisation.forEach((useless, index) => {
          res.push([])
          annotationsIn.value.forEach((transcription) => {
            res[index].push(transcription.result.data.localisation[0].sublocalisations.localisation[index])
          })
        })
      } else if(annotation_type == 'auto-summary'){
          getMetadataBlock(annotationsIn.value[0].result,'transcription').topic_metadata.forEach((topic)=>{
            if(topic){
              const firstTransciprtionInTopic = _.find(
                getMetadataBlock(annotationsIn.value[0].result,'transcription').localisation[0].sublocalisations.localisation,
                e=>e.data.topic == topic.id
              )
              if(firstTransciprtionInTopic){ // if the topic is used in the transcription
                res.push([
                  {
                    tcin: firstTransciprtionInTopic.tcin,
                    tcout: firstTransciprtionInTopic.tcout,
                    data: {
                      topic: topic.id,
                      text : [ topic.summary ]
                    },
                  }
                ])
              }
            }
          })
        }
    }
    return _.sortBy(res,(array)=>unixToTimestamp(array[0]?.tcin))
  })

  const algos = computed(() => { // List the name of the algorithm
    const res = []
    if (allFetched.value) {
      annotationsIn.value.forEach((annotation) => {
        res.push(annotation.result.data[0]?.algorithm)
      })
    }
    if (res.length == 0) return null
    return res
  })


  const tabsProps = computed(()=>{
      return {data: data.value,
              transcriptions: data.value.step?.annotation_type == 'auto-summary' ? transcriptions.value  : undefined,
              userAnnotations: userAnnotations.value,
              withTC: options.value.last_timecodes,
              algos: algos.value,
              status: annotationsOut.value[annotationInfo.value?.index]?.annotation_status
      }
    })

  const panelSize = computed(()=>{
    switch(annotation_type) {
      case 'span' :
        return 'col-span-2';
      default :
        return 'col-span-3'
    }
  })

    const layout = computed(() => {
      if(annotation_type ==='span'){
        if (isPlayerFocused.value) {
          return {
            left: 'col-span-3',
            center: 'col-span-7',
          }
        }
        // layout habituel
        return {
          left: panelSize.value,
          center: 'col-span-8',
        }
      }
      return {
        left: panelSize.value,
        center: 'col-span-7',
      }
    })

    watch(layout, () => {
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 1);
    });



    const handleSegmentClick = (event: {tcin: string|number, index: number, fromVideo?: boolean,fromSpan?: boolean, event?: MouseEvent }) => { // Lorsqu'un segment est cliqué
      if(event.index == undefined ){
        event.index = _.findIndex(locals.value.filter(el => el?.tclevel !== undefined),tr=>tr.tcin == event.tcin || (tr.tcin <= event.tcin && tr.tcout >= event.tcin) )
      }
      bestIndex = event.index
      if(event.fromSpan||!options.value.player) scrollToSegment({bestIndex: event.index,tcin: event.tcin}) // if the sync is enabled, let the player scroll to the right segment
      if ( options.value.transcription === true ) {
        event.tcin = unixToTimestamp(event.tcin) - options.value.jump_before_offset
        if ( !options.value.ctrlWordClick || event.event?.ctrlKey) {
          moleculeAnnotationLeftPanelRef.value?.updateVideoTimecode(event);
        }
      }
    }


    const highlightSegment = (index: number) => {
        getSelectedSegment()?.classList?.remove('selected-segment')
        !isEvaluatedSpan && moleculeAnnotationRef.value?.listRefs[index].classList.add('selected-segment')
    }

    const handleVideoTimelineClick = (event) => {
      if ( options.value.player === true && (event.bestIndex != event.lastIndex) ) {
        scrollToSegment(event)
      }
    }

    const scrollToSegment = (event : {bestIndex: number, fromHistory?: boolean, tcin?: number}) => { // Lorsque la video change de timecode
        bestIndex = event.bestIndex
        highlightSegment(event.bestIndex)
        if(!event.fromHistory) addTimecodeHistory(event.tcin ?? locals.value[event.bestIndex]?.tcin  )

        const targetWord = (moleculeAnnotationRef.value.listRefs[event.bestIndex] as HTMLDivElement).querySelector(`[tcin="${event.tcin}"]`)
        // if targerWord is defined (which imply tcin is present), scroll directly to the targetted word
        if (targetWord) scrollSegmentIntoView(targetWord)
        else{
          const segment = moleculeAnnotationRef.value?.listRefs[event.bestIndex]
          const segmentPosition = segment.getBoundingClientRect().top
          // Auto-scroll if the next segment is near the center of the screen
          // if the action comes from user, scroll every time
          if ((Math.abs(window.innerHeight/2 - segmentPosition)   < 200) || !event.fromHistory) {
            scrollSegmentIntoView(segment);
          }
        }
    }

    const jumpToTopic = (event: {topic: number, event?: Event }) => {
      let firstTranscriptionIndex
      if(event.event?.ctrlKey){
        firstTranscriptionIndex = topics.value.findIndex((topic,index) => topics.value[index-1] == event.topic && topic != event.topic) - 1
      }
      else{
        firstTranscriptionIndex = topics.value.findIndex((topic) => topic == event.topic)
      }
      const firstTopicListIndex = topics.value.reduce((acc,topic,index)=>{
        if(_.indexOf(topics.value,topic) == index){
          acc.push(topic)
        }
        return acc
      },[] ).findIndex(topic => topic == event.topic)
      if(tabsRef.value?.moleculeAnnotationRef) tabsRef.value.sentenceCarouselFunction(firstTopicListIndex)
      moleculeAnnotationLeftPanelRef.value?.updateVideoTimecode({tcin:locals.value[firstTranscriptionIndex].tcin,tcout:locals.value[firstTranscriptionIndex].tcout,})
      moleculeAnnotationLeftPanelRef.value?.videoPlayer.seek()
      if (firstTranscriptionIndex >= 0) scrollSegmentIntoView(moleculeAnnotationRef.value.listRefs[firstTranscriptionIndex].firstElementChild, 'start')
    }

  const markAsModified = () => {
    if (isAnnotationEditable.value) markUnsavedChanges()
  }

  const annotationComponent = computed(() => {
    switch (annotation_type) {
      case 'segmentation':
      case 'auto-summary':
          return {component: MoleculeSegmentation, props: {
            block: getMetadataBlock(result.value,'transcription'),
            locals: pureTranscriptions.value,
            colors: colors.value,
            topics: topics.value,
            tcOffset : data.value.media?.player_parameters?.tc_offset ?? 0,
            transcriptions: tabsRef.value?.moleculeAnnotationRef?.locals
          },
          events:{ 'on-segment-click': handleSegmentClick }}
      case 'transcription':
        return {component: MoleculeTranscription, props: {
          transcriptions: transcriptions.value,
          userAnnotations: userAnnotations.value,
          algos: algos.value,
          status: annotationsOut.value[annotationInfo.value?.index]?.annotation_status
          },
          events:{ 'on-segment-click': handleSegmentClick }}

      case 'span':
          return { component :MoleculeSpan,
            props: { isAnnotationEditable: isAnnotationEditable.value, isEvaluatedSpan: isEvaluatedSpan.value},
            events:{ 'on-segment-click': handleSegmentClick,
                    'update:spansChanged': (val) => {
                      hasAnnotationBeenEdited.value = val
                      if (val) markAsModified()
                    }
             }
          }
      case 'video-segmentation':
        return {
          transcription:
                getMetadataBlock(result.value,'transcription') ?
            {

              component: MoleculeSegmentation,
              props:{
                block: getMetadataBlock(result.value,'transcription'),
                locals: pureTranscriptions.value,
                topics: topics.value,
                tcOffset : data.value.media?.player_parameters?.tc_offset ?? 0,
              },
              events:{
                'on-segment-click': handleSegmentClick,
                'segmentation': (event) => useTimeline().emit('transcription-split', event),
                'fusion': (event) => useTimeline().emit('transcription-fusion', event),
              }
            } : null ,
            video : {
              component: MoleculeVideoSegmentation,
              props: {
                transcription: getMetadataBlock(result.value,'transcription'),
                block: restoreTimelineStyles(
                  getMetadataBlock(result.value, 'timeline'),
                  annotationsIn.value?.[0]?.result
                    ? getMetadataBlock(annotationsIn.value[0].result, 'timeline')
                    : null
                ),
              },
              events:{
                "update:timeline" : (event) => {
                  hasAnnotationBeenEdited.value = event
                  if (event) markAsModified()
                }
              }
            }
        }
    }

})

    function segmentationCallback(event: {tc: number|string}){
      const timecodeMs = unixToTimestamp(event.tc) * 1000
      const segment = useTimeline().segmentManager.getSegmentsByTime(timecodeMs,1)[0];

      if (segment == undefined) {
        throw new SegmentNotFoundError(event.tc)
      }

      useTimeline().segmentManager.splitItem(timecodeMs,segment.id)
    }

    function fusionCallback({tc} : {tc: string|number}){
      const timecodeMs = (typeof tc == 'number') ? tc * 1000 : unixToTimestamp(tc) * 1000
      const segments = useTimeline().segmentManager.getSegmentsByTime(timecodeMs,1)

      useTimeline().segmentManager.fusionItems(segments)

    }

  const handleSubmit = ({ showToast = true, message = null }: { showToast?: boolean; message?: string | null })  => {
    emit('submit-annotation', { options: { showToast, message}  })
  }

  const handleFinish = () => {
    emit('finish-annotation', { options: {showToast: true} })
  }

  const handleSkip = () => emit('skip-annotation', { locals: {}, options: { showToast: true } })

  onMounted(async () => {
    spanService.tagOverlayPanel.value = tagOverlayPanel.value
    try {
      $amalia = await usePlayer()
      const data = amaliaTranscriptionData.value
      if (!data) return
      if (AmaliaPlayerService.TAG_TRANSCRIPTION !== data.id) {
        console.error(
          `${data.id} should be the same as plugin id ${AmaliaPlayerService.TAG_TRANSCRIPTION}`
        )
        return
      }

      const metadataManager = $amalia?.mediaPlayerElement?.metadataManager
      metadataManager?.addMetadata(data)
      const isLoaded = metadataManager?.hasMetadataKey(data.id)

      if (!transcriptionContainer.value || !isLoaded) return
      $amalia.createTranscription(transcriptionContainer.value)
    } catch (err) {
      console.error('Failed to load player metadata:', err)
    }
  })

  let autoSaveInterval: NodeJS.Timeout | null = null
   onMounted(()=>{
    autoSaveInterval = setInterval(() => {
      const lastAutoSave = new Date().toLocaleTimeString('fr-FR')
      if(hasAnnotationBeenEdited.value && isAnnotationEditable.value){
        handleSubmit({ showToast: true, message:  t('annotation.toasts.lastAutoSave', { time :lastAutoSave }) })
        hasAnnotationBeenEdited.value = false
        savedSpansSignature = spansSignature.value
      }
    }, 60 * 1000)

    window.addEventListener("keydown", globalKeydown);

    watch(()=> allFetched.value,() => {
        if(allFetched.value == true){
          videoSrc.value = annotationsIn.value[0]?.result.asset.url
          media_type.value = annotationsIn.value[0]?.result.asset.media_type
          const tcOffset = data.value.media?.player_parameters?.tc_offset ?? 0;
          setTcOffset(tcOffset);
        }
    })

    watch(()=>moleculeAnnotationRef.value,(value)=>{
        if (value && savedSpansSignature === null){
          savedSpansSignature = spansSignature.value
        }
        if (value && annotationsOut.value.length < 1){
          handleSubmit({showToast: false})
        }
      })
  })

  onBeforeUnmount(() => {
    clearInterval(autoSaveInterval);
  });

  function triggerResize() {
    globalThis.dispatchEvent(new Event('resize'));
  }

  const handleSpacebar = (event) => {
    if (annotation_type !== 'span' &&  annotation_type != 'video-segmentation') {
      // ctrl => création rupture après, sinon avant
      moleculeAnnotationRef.value.handleSegmentation({ index: !event.ctrlKey ? bestIndex : bestIndex - 1})
      return;
    }
    currentTime.value = $amalia.callSeek();
    if (currentTime.value === 0 && isPlaying.value === false) {
      isPlaying.value = true
    } else if (currentTime.value > 0) {
      isPlaying.value = !isPlaying.value
    }
    if (isPlaying.value === false) {
      $amalia.onPause()
    } else {
      $amalia.onPlay()
    }
  }

  const globalKeydown=(event) =>{
    if(event.key && event.target.tagName != "INPUT" && event.target.tagName != "TEXTAREA"){
      const key = event.key.toUpperCase();
        switch (key) {
          case "W"://recule de 10
            navigateWithkeyboard(-10,null);
            break;
          case "X"://recule de 5
            navigateWithkeyboard(-5,null);
            break;
          case "C"://recule de 1
            navigateWithkeyboard(-1,null);
            break;
          case "V"://avance de 1
            navigateWithkeyboard(1,null);
            break;
          case "B"://avance de 5
            navigateWithkeyboard(5,null);
            break;
          case "N"://avance de 10
            navigateWithkeyboard(10,null);
            break;
          case "A":
            options.value.timecode_bloc = !options.value.timecode_bloc;
            break;
          case "Z":
            options.value.timecode_segment = !options.value.timecode_segment;
            break;
          case "E":
            options.value.player = !options.value.player;
            break;
          case "R":
            options.value.number_segment = !options.value.number_segment;
            break;
          case (" "): // Gérer l'espace
            handleSpacebar(event);
            break;
          default:
        }
    }
  }

  const getSelectedSegment = () : HTMLDivElement =>{
    let segmentArray : Array<HTMLDivElement> | HTMLCollection = moleculeAnnotationRef.value?.listRefs
    if (segmentArray instanceof HTMLCollection) segmentArray = [...segmentArray]
    const selected_element : HTMLDivElement =  segmentArray?.find(ref =>
      ref.classList?.contains('selected-segment')
    );
    return selected_element
  }

  const navigateWithkeyboard = (param,action) => {
    // deactivate keybaord navigation on STREAMedia
    // TODO: Refacto the keybaord shortcut outside of this,
    // and do something like /utils/vis-timeline/keyboard-shortcuts.ts
    if(annotation_type === 'video-segmentation' ) return
    const elementWithTestClass  = getSelectedSegment();
    if (bestIndex < 0) return;

    const lastIndex = moleculeAnnotationRef.value?.listRefs.length - 1
    bestIndex = (elementWithTestClass && bestIndex < lastIndex) ?
      bestIndex + param : bestIndex;
    if (elementWithTestClass && bestIndex === lastIndex) {
      bestIndex = bestIndex + param
    }
    if (bestIndex > lastIndex) {
      bestIndex = lastIndex
    }
    if (bestIndex < 0) {
      bestIndex = 0
    }
    handleSegmentClick({tcin: locals.value[bestIndex].tcin, tcout: '0', index: bestIndex})
  }

  onUnmounted(()=>{
    resetPlayer()
  })

    const tagOverlayPanel = ref()

    watch(spanService.tagContextMenuEvent, async (event) => {
      if (!event) return
      if (tagOverlayPanel.value?.visible) {
        tagOverlayPanel.value.hide()
        await nextTick()
      }
      tagOverlayPanel.value.show(event)
      spanService.tagContextMenuEvent.value = null
    })

    const tagPluginName = computed(() =>{
      const nameMainPlugin = getPluginList.value.find(plugin=>plugin.display_config?.main_plugin)?.data_property
      return Object.entries(spanService.tagContextMenuSpan.value?.plugins ?? {})
        .find(([name,value]) => name == nameMainPlugin )?.[1]?.[0]?.label ?? ''
    }
    )

    function onStatusUpdate(newStatus: string) {
      if (spanService.tagContextMenuSpan.value) {
        spanService.tagContextMenuSpan.value.verified = newStatus === Status.VERIFIED
        spanService.applySpan(spanService.tagContextMenuSpan.value)
        tagOverlayPanel.value?.hide()
      }
    }

    function onEditFromPophover(span: any) {
      tagOverlayPanel.value?.hide()
      spanService.spanForm.value?.open({ span })
    }

    function onRemoveFromPophover(span: any) {
      const pluginKey = Object.keys(span.plugins ?? {})
        .find(key => span.plugins[key]?.[0]?.plugin_id)
      if (pluginKey !== undefined) {
        span.plugins[pluginKey] = []
      }
      spanService.applySpan(span)
      tagOverlayPanel.value?.hide()
    }

    const spansToVerify = computed(() => {
      const spanService = useSpanService()
      const { spanArray, mainPluginIndex, mainPluginId } = spanService

      return spanArray.value.filter((span) => {
        if (!span?.nodes) return false
        if (span.verified) return false

        const mainPlugin = pluginList.value.find(x => x.id == mainPluginId.value)
        if (!mainPlugin) return false

        if (mainPlugin.available_plugins?.length !== 0) {
          const pluginName = mainPlugin.available_plugins?.[span?.plugins?.[mainPluginIndex.value]?.[0]?.ext_id]
          const pluginConfig = pluginList.value.find(x => x.name == pluginName)
          return pluginConfig?.display_config?.is_verifiable === true
        } else {
          return mainPlugin.display_config?.is_verifiable === true
        }
      })
    })

    const spansToVerifyCount = computed(() => spansToVerify.value.length)
    const hasSpansToVerify = computed(() => spansToVerifyCount.value > 0)
  provide('spanService',spanService)

  provide('plugin-config', config)

  provide('handleSegmentClick', handleSegmentClick)

  provide('isAnnotationEditable',isAnnotationEditable)

  provide('annotation_type',annotation_type)

  provide('spans',spans)

  provide('transcriptions', transcriptions)

  provide('scrollToSegment',scrollToSegment)

  provide('jumpToTopic',jumpToTopic)

  provide('data',data)

  provide('span',{
   locals :  locals
  })

  provide('isPlayerFocused', isPlayerFocused)

  return {
    annotationInfo,
    isAdminOrSuperAdmin,
    options,
    annotation_type,
    annotationStatus,
    handleSubmit,
    handleFinish,
    handleSkip,
    listRefs,
    handleFocusElement,
    handleSelection,
    videoSrc,
    locals,
    moleculeAnnotationRef,
    handleVideoTimelineClick,
    annotationComponent,
    transcriptions,
    pureTranscriptions,
    sortBy,
    unixToTimestamp,
    moleculeAnnotationLeftPanelRef,
    tabsProps,
    tabsRef,
    isAnnotationEditable,
    panelSize,
    getSelectedSegment,
    navigateWithkeyboard,
    globalKeydown,
    jumpToTopic,
    allow_skip,
    layout,
    t,
    abondanDialog,
    finishDialog,
    triggerResize,
    media_type,
    transcriptionContainer,
    isEvaluatedSpan,
    onStatusUpdate,
    tagOverlayPanel,
    spanService,
    tagPluginName,
    onEditFromPophover,
    onRemoveFromPophover,
    hasSpansToVerify,
    spansToVerifyCount
  }
},
})
