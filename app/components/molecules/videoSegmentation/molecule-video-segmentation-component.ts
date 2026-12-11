import useTimeline, {resetTimeline} from '~/composables/useTimeline';
import { usePlayer } from '~/composables/usePlayer';
import type AmaliaPlayerService from '~/services/amalia-player-service';
import type TimelineManager from '~/utils/vis-timeline/timeline-manager';
import TimelinePlugin from '~/utils/vis-timeline/timeline-plugin';
import AtomSegmentForm from '~/components/atoms/segmentForm/AtomSegmentForm.vue';
import AtomSegmentDetails from '~/components/atoms/timeline/AtomSegmentDetails.vue';
import AtomTimelineLegend from '~/components/atoms/timeline/AtomTimelineLegend.vue';
import { useTimelineOverview } from '~/composables/useTimelineOverview';
import type { SegmentDetails } from '~/utils/vis-timeline/timeline-ui';
import _ from 'lodash'
import {extractVideoSegments, convertDatasetToAmalia, toMs} from '~/utils/vis-timeline/video';
import {SegmentNotFoundError} from '~/utils/errors/errors'
import type {TimelineEventPropertiesResult} from "vis-timeline/standalone"
import { createTimelineHelper, type TimelineHelper } from '~/helpers/timelineHelper';
import type { VideoSegmentationSettings } from '~/api/generate';
import { formatTimeDetailed } from '~/utils/utils'

export default defineComponent({
  name: 'MoleculeVideoSegmentation',
  components: {AtomSegmentForm, AtomSegmentDetails, AtomTimelineLegend},
  props:{
    transcription: Object,
    block: Object
  },
  emits:["update:timeline"],
  setup(props, {emit}) {

    const {block} = props
    const isAnnotationEditable = inject<Ref<boolean>>('isAnnotationEditable')

    let timelineManager: TimelineManager | undefined = undefined;

    let helper : TimelineHelper

    const player = ref<AmaliaPlayerService>();
    const segmentForm = ref()
    const currentGroupPlugins = ref<PluginWithIdDto[]>([])
    const {getStepSettings} = storeToRefs(useRefreshStore())
    const settings = computed<VideoSegmentationSettings | undefined>(()=>getStepSettings.value)
    // missing on steps created before the setting existed, so shown by default
    const showControlPanel = computed(() => settings.value?.control_panel !== false)
    const { t } = useI18n()

    const verifiableMode = ref()

    const timelineVerifyFilterValue = ref<'all' | 'verified' | 'unverified'>('all')

    const segmentCurrentlyFocused = ref<Segment|undefined>()

    const isCurrentSegmentBlank = computed(()=>{
      return timelineManager?.plugins?.isThisGroupBlank(segmentCurrentlyFocused.value?.group)
    }
    )

    const currentPlayheadPosition = ref(new Date(0))

    const showSegmentTrimButtonIn = computed(()=> currentPlayheadPosition.value < segmentCurrentlyFocused.value?.end)
    const showSegmentTrimButtonOut = computed(()=> currentPlayheadPosition.value > segmentCurrentlyFocused.value?.start )

    const VIDEO_SEGMENTATION_KEYBINDS = {
      'i': ()=>  timelineManager?.segmentManager.moveBorderToTime(helper.getFocusedItem(),helper.getPlayHeadTime(),'start') ,
      'o': () => timelineManager?.segmentManager.moveBorderToTime(helper.getFocusedItem(),helper.getPlayHeadTime(),'end') ,
    }

    /**
     * Hold the verified status of each group
     * @example
     * {
     *  "group_id_1": true, // this group is verified
     *  "group_id_2": false, // this group is not verified
     * }
     **/
    const groupSummary = ref<Record<string, boolean>>({})

    const timelineVerifyFilterOptions = computed(() => {
      const states = Object.values(groupSummary.value)
      const verified = states.filter(Boolean).length
      return [
        { label: t('timeline.rows.verifyFilter.all'), value: 'all', count: states.length },
        { label: t('timeline.rows.verifyFilter.verified'), value: 'verified', count: verified, icon: 'pi-check-circle' },
        { label: t('timeline.rows.verifyFilter.unverified'), value: 'unverified', count: states.length - verified },
      ]
    })

    const refreshGroupSummary = (manager: TimelineManager) => {
      const result: Record<string, boolean> = {}
      manager.items?.forEach((item: any) => {
        if (item?.group == null) return
        result[item.group] = result[item.group] || !!item.is_verified
      })
      groupSummary.value = result
    }

    watch([timelineVerifyFilterValue,groupSummary], ([filter,group]) => {
      timelineManager?.filterTimelineByVerified(filter, group)
    },{deep:true})

    // ---- TOOLBAR & SELECTED SEGMENT PANEL ---- //

    const overview = useTimelineOverview()

    const zoomControls = [
      { key: 'zoomOut', icon: 'pi pi-minus', action: () => timelineManager.zoomOut() },
      { key: 'fit', icon: 'pi pi-arrows-h', action: () => timelineManager.fitTimeline() },
      { key: 'zoomIn', icon: 'pi pi-plus', action: () => timelineManager.zoomIn() },
    ]

    function playSegment(segment: SegmentDetails | Segment) {
      if ("startMs" in segment && "endMs" in segment) timelineManager.videoSync.playRange(segment.startMs, segment.endMs)
      else if ("start" in segment && "end" in segment) timelineManager.videoSync.playRange(segment.start, segment.end)
    }

    function editSegment(segment: SegmentDetails) {
      const item = timelineManager.items.get(segment.id)
      if (item) openSegmentForm(item)
    }

    onUnmounted(() => {
      resetTimeline();
      document.removeEventListener('keydown', callbackVideoSegmentationKeybind )
    });


    const annotationRegister = useAnnotationTypeRegistry()

    //  ---- CALLBACKS ----- //

    function splitOverride  () {

      const segment = toMs(helper.getFocusedItem())

      if(segment && timelineManager.plugins.isThisGroupSplittable(segment.group)){
        const currentTime = timelineManager.video.callSeek() * 1000;
        if( currentTime < segment.end && currentTime > segment.start) {
          timelineManager.segmentManager.splitItem(
            currentTime,
            segment.id,
          );
        }
      }
    };

    function callbackReportMovingEdge(prevPosition: number, newPosition: number,edge: 'start' | 'end'){

      timelineManager.plugins.forEachRuleTargeted(helper.getFocusedItem().group,'split',({plugin})=>{

        const group_id = plugin.data_property
        let [a,b] = timelineManager.segmentManager.getSegmentsByTime(prevPosition, group_id )
        if(!b){ // if the edge do not share the same timecode, either take the next or previous item
          if(edge=='start') b = timelineManager.segmentManager.getPrevSegment(a)
          else b = timelineManager.segmentManager.getNextSegment(a)
        }
        timelineManager.items.update([{id:b.id , start: newPosition},{id:a.id , end: newPosition}])

      })

    }

    function callbackReportSplitting(id: number) {
      const splittedSegment = timelineManager.items.get(id);
      timelineManager.plugins.forEachRuleTargeted(splittedSegment.group,'split',({plugin})=>{

          const targetSegment = timelineManager.segmentManager.getSegmentsByTime(
            splittedSegment.start,
            plugin.data_property,
          )[0];

          timelineManager.segmentManager.splitItem(
            splittedSegment.start,
            targetSegment.id,
          );

      })
    }

    function callbackReportFusion(tc: number,newItem: any){

      timelineManager.plugins.forEachRuleTargeted(newItem.group,'split',({plugin})=>{
        const segments = timelineManager.segmentManager.getSegmentsByTime(tc,plugin.data_property)
        timelineManager.segmentManager.fusionItems(segments)
      })

    }

    // visually update subgroup stacking order, it limit the number of stacking lines
    function restackGroupSubgroups(groupId: unknown) {
      const timeline = timelineManager.timeline
      const group = timeline?.itemSet?.groups?.[groupId as any];
      if (!group) return;
      group._updateSubgroupsSizes();
      group.orderSubgroups();
      group.stackDirty = true;
      timeline!.redraw();
    }

    function doubleClickCallback(event : TimelineEventPropertiesResult) {
      if (!isAnnotationEditable?.value) return
        // segment that ewill be open in the modal
        let segment: Segment | undefined = helper.getFocusedItem()

        let deleteCreatedSegment = undefined

        // Wether a segment has been created by the double-click or not
        let segmentHasBeenCreated = false

        // decide to wether or not add item

        if(!segment &&  (timelineManager.plugins.isThisGroupBlank(event.group) && timelineManager.plugins.isThisGroupAdd(event.group) ) ) {
          try{
            const start = event.time.getTime()
              const end = Math.min(
                start + timelineManager.video.getDuration(true) / 30,
                timelineManager.video.getDuration(true)
              )

              const id = timelineManager.items.add({
                start,
                end,
                title: `IN ${formatTimeDetailed(start)} — OUT ${formatTimeDetailed(end)}`,
                group: String(event.group),
                plugins: {},
                editable: {updateTime:true,remove:true,annotate: timelineManager.plugins.isThisGroupAnnotable(event.group)}
              })[0]
            if(!id) return
            timelineManager.items.update({id,subgroup:`${id}`})
            timelineManager.timeline.setSelection([id])
            segmentHasBeenCreated = true
            deleteCreatedSegment = () => {timelineManager.items.remove(segment.id)}
            segment = timelineManager.items.get(id)
          } catch(e){
            console.error(e)
          }
        }

        if(segment && (!settings.value?.quick_create || !segmentHasBeenCreated ) && timelineManager.plugins.isThisGroupAnnotable(segment.group)) openSegmentForm(segment, deleteCreatedSegment)

    }

    function openSegmentForm(segment: Segment, closeFunction?: () => void) {
      const pluginsToShow = timelineManager.plugins.getPluginsFromGroupId(segment.group)
      currentGroupPlugins.value = pluginsToShow?.length ? pluginsToShow : undefined
      segmentForm.value.open(toMs(segment),{closeFunction})
    }

  function verifySegment(segment: Segment) {
    if (!isAnnotationEditable?.value) return

    timelineManager.segmentManager.verify(segment)

    timelineManager.refreshGroupLabel(segment.group)
    overview.refresh()
  }

    function launchClickedSegment(event: TimelineEventPropertiesResult){
      const targetArray = timelineManager.segmentManager.getSegmentsByTime(event.time.getTime(), event.group)
      if(targetArray.length != 1  && !targetArray[0] ) return
      const target = targetArray[0]!
      playSegment(target)
    }

    function hasOnlyOneEdgeHasBeenMoved(item: Segment){
      const refItem : Segment = toMs(timelineManager.items.get(item.id)) // the item in the dataset with original start and end
      const msItem = toMs(item)
      if(!refItem || !msItem){
        throw Error('Error') }
      return !( (refItem.start != msItem.start && refItem.end != msItem.end) || (refItem.start == msItem.start && refItem.end == msItem.end) )
    }


    function callbackVideoSegmentationKeybind(event){
      return
      //disable keybinds for now
      // if(event.target.localName == 'input' || event.target.localName == 'textarea' || event.target.localName == 'button') return
      // VIDEO_SEGMENTATION_KEYBINDS[event.key]?.()
    }

    function callbackAvoidOverlapping(item: Segment,edge: "start"| "end"){
      let segments: Segment[] = []
      if(edge == "start"){
        segments = timelineManager.segmentManager.getSegmentsByTime(item.start, item.group)
      }
      else if(edge == "end"){
        segments = timelineManager.segmentManager.getSegmentsByTime(item.end, item.group)
      }

      if(segments.length == 0)  throw Error("The updated position of the segment is not correct") // When their is void in the timeline


      const otherSegment = segments.find(s=>s.id != item.id)

      if(otherSegment){ // OVERLAPPING : the updated edge's time overlap an existing itmm
        if(edge == "start"){
          timelineManager.items.update({id: otherSegment.id, end: item.start})
        }
        else if(edge == "end"){
          timelineManager.items.update({id: otherSegment.id, start: item.end})
        }
      }

      else{ // NO OVERLAPPING: the updated edge's is in the timeline void
        let target : Segment
        if (edge == "start"){
           target = timelineManager.items.get({
            filter: (datasetItem : Segment ) => {
              return item.group == datasetItem.group && toMs(datasetItem).end < toMs(item).start
            },
            order: (a, b) => toMs(b).end - toMs(a).end
          })[0] as Segment
          timelineManager.items.update({id: target.id, end: item.start })
        }

        if (edge == "end"){
           target = timelineManager.items.get({
            filter: (datasetItem : Segment ) => {
              return item.group == datasetItem.group && toMs(datasetItem).start > toMs(item).end
            },
            order: (a, b) => toMs(a).end - toMs(b).end
          })[0] as Segment
          if (!target) throw Error("Error while moving segment")
          timelineManager.items.update({id: target.id, start: item.end })
        }
      }

    }

    function moveCallback(item, callback) {
        const segment = toMs(helper.getFocusedItem())

        if(!segment) return callback(null)
        if(timelineManager.plugins.isThisGroupBlank(item.group)){
          callback(item)
          return restackGroupSubgroups(item.group)
        }
        if(!hasOnlyOneEdgeHasBeenMoved(item)){
          return callback(null)
        }
        try{
          const edge = (segment.start != toMs(item).start) ? "start" : "end"
          if( !checkIfNewPositionIsValid(toMs(item),segment, edge ) ){
            callback(null)
          }
          else {
            callbackAvoidOverlapping(toMs(item),edge)
            callback(item)
            callbackReportMovingEdge(edge == "start" ? segment.start : segment.end, edge == "start" ? (item.start as Date).getTime() : (item.end as Date).getTime(),edge)
          }
        }
        catch(e){
          console.warn('Incorrect modification of timeline item.\n The original error : ', e)
          callback(null)
          }
    }

    function checkIfNewPositionIsValid(movingItem, ref, edge : "start"|"end"){
      // Check that edited item has a positive size at the end
      if(edge == "end"){
        return movingItem.end > ref.start
      }
      else {  // edge == start
        return movingItem.start < ref.end
      }
    }

    onMounted(async () => {
      try {
            player.value = await usePlayer();
            const plugins = new TimelinePlugin();
            timelineManager = useTimeline({
              items: extractVideoSegments(block, plugins),
              plugins,
              isAnnotationEditable: isAnnotationEditable?.value ?? false,
              shortcuts: isAnnotationEditable?.value
                ? { "s": splitOverride }
                : undefined,
              options:{
                multiselect: false,
                itemsAlwaysDraggable: false,
                editable: {
                  remove: isAnnotationEditable?.value ?? false,
                  updateTime: isAnnotationEditable?.value ?? false,
                  overrideItems: !isAnnotationEditable?.value
                },
                onMoving: (item, callback)=>{
                    const focus = toMs(helper.getFocusedItem())
                    if( focus &&  ( focus.start !=  (item.start as Date).getTime() && focus.end != (item.end as Date).getTime() ) || focus.id != item.id ){
                      return callback(null)
                    }
                    return callback(item)
                },
                onMove: (item, callback) => {
                  moveCallback(item, updatedItem => {
                    callback(updatedItem)
                  })
                },
                onRemove : (item,callback) =>  {
                  if( timelineManager.plugins.isThisGroupBlank(item.group)){
                    callback(item)
                  }
                  else{
                    if(item.end ){
                      const items = timelineManager.segmentManager.getSegmentsByTime((item.end as Date).getTime(), item.group)
                      timelineManager.segmentManager.fusionItems(items)
                    }
                    callback(null)
                  }
                }
              }
            });
            helper = createTimelineHelper(timelineManager)
            timelineManager.on('update:timeline', (event:TimelineEventPropertiesResult) => {
              // keep counts in sync when segments are added/removed/(un)verified
              refreshGroupSummary(timelineManager)
              // refresh the state of the focused item (take in account edits)
              segmentCurrentlyFocused.value = helper.getFocusedItem()
              emit('update:timeline',event)
            })
            timelineManager.once('ready', () =>{
              verifiableMode.value = timelineManager.verifiableMode
              overview.bind(timelineManager)
              refreshGroupSummary(timelineManager)
            })
            timelineManager.on('split', callbackReportSplitting);
            timelineManager.on('fusion',callbackReportFusion)
            timelineManager.on('validate-segment', (segment: Segment) => verifySegment(segment))
            document.addEventListener('keydown', callbackVideoSegmentationKeybind )
            // TODO rename event to `transcription-segmentation`
            timelineManager.on('transcription-split', ({tc}) => {
              const timecodeMs = unixToTimestamp(tc) * 1000
              timelineManager.plugins.forEachRuleTargeted('segmentation', 'split', ({plugin})=>{
                const segment = timelineManager.segmentManager.getSegmentsByTime(timecodeMs, plugin.data_property )[0]
                if (segment == undefined) throw new SegmentNotFoundError(tc)
                timelineManager.segmentManager.splitItem(timecodeMs, segment.id)
              })
            })

            timelineManager.on('transcription-fusion', ({tc}) => {
              const timecodeMs = (typeof tc == 'number') ? tc * 1000 : unixToTimestamp(tc) * 1000
              timelineManager.plugins.forEachRuleTargeted('segmentation', 'split', ({plugin})=>{
                const segments = timelineManager.segmentManager.getSegmentsByTime(timecodeMs, plugin.data_property)
                timelineManager.segmentManager.fusionItems(segments)
              })
            })
            timelineManager.on('select', (event) => {
             segmentCurrentlyFocused.value = helper.getFocusedItem()
            })
            timelineManager.on('doubleClick', (event) => {
              doubleClickCallback(event)
            })
            timelineManager.on('timechanged',()=>currentPlayheadPosition.value = timelineManager?.timeline?.getCustomTime('playhead'))
            timelineManager.on('click', (event : TimelineEventPropertiesResult)=>{
              if(event.event.ctrlKey) launchClickedSegment(event)
            })
            annotationRegister(
              'timeline',
              {
                formatForSave: (locals,block,meta)=>{
                  if(block){
                    const patched = _.cloneDeep(block)

                    patched.localisation[0].sublocalisations.localisation = convertDatasetToAmalia(timelineManager.items, plugins)

                    return patched
                  }
                  else console.warn('pas de block')
                }
              }
            )
            annotationRegister(
            'init-STREAMedia',
            {
              formatForSave: (data,block,meta)=>{
                if(!data.find( d => d.type == 'timeline')) {
                  data.push({...data[0],localisation:[{sublocalisations:{localisation:[]}}],type:'timeline'})
                }
               return data
              }
          }
        )


      } catch (e) {
        console.error(e);
      }
    });


    // filter of the MultiSelect Primevue component
    const rowsFilter = ref<{ filterValue: string | null }>()

    function resetVisibleRows() {
      overview.visibleRowIds.value = overview.rows.value.map(r => r.id)
      if (rowsFilter.value) rowsFilter.value.filterValue = null
    }

    function createSegment(segment: Segment){
      segment.content = Object.values(segment.plugins)?.find(plugin=>plugin.length)?.[0]?.label ?? ""
      timelineManager.items.update(segment)
    }


    return {
      t,
      showControlPanel,
      ready: overview.ready,
      stats: overview.stats,
      legend: overview.legend,
      rows: overview.rows,
      visibleRowIds: overview.visibleRowIds,
      verifiableMode,
      rowsFilter,
      isCurrentSegmentBlank,
      resetVisibleRows,
      selectedSegment: overview.selectedSegment,
      zoomControls,
      playSegment,
      editSegment,
      player,
      segmentForm,
      segmentCurrentlyFocused,
      showSegmentTrimButtonIn,
      showSegmentTrimButtonOut,
      VIDEO_SEGMENTATION_KEYBINDS,
      createSegment,
      currentGroupPlugins,
      timelineVerifyFilterValue,
      timelineVerifyFilterOptions
    };
  },
});
