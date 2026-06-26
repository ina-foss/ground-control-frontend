import useTimeline, {resetTimeline} from '~/composables/useTimeline';
import { usePlayer } from '~/composables/usePlayer';
import type AmaliaPlayerService from '~/services/amalia-player-service';
import TimelineManager from '~/utils/vis-timeline/timeline-manager';
import AtomSegmentForm from '~/components/atoms/segmentForm/AtomSegmentForm.vue';
import _ from 'lodash'
import {extractVideoSegments, convertDatasetToAmalia, toMs} from '~/utils/vis-timeline/video';

export default defineComponent({
  name: 'MoleculeVideoSegmentation',
  components: {AtomSegmentForm},
  props:{
    block: Object
  },
  setup(props) {

    const {block} = props

    let timelineManager: TimelineManager;

    const player = ref<AmaliaPlayerService>();
    const selectedSegment = ref<any>();
    const segmentForm = ref()
    const currentZone = ref<String>(DisplayZone.SPAN_MODAL_LEFT)

    onUnmounted(() => {
      resetTimeline();
    });


    const annotationRegister = useAnnotationTypeRegistry()

    //  ---- CALLBACKS ----- //

    function splitOverride  () {
      const currentTime = timelineManager.video.callSeek() * 1000;
      if(selectedSegment.value == undefined) return
      if (selectedSegment.value.group == 2 && currentTime < selectedSegment.value.end && currentTime > selectedSegment.value.start) {
        timelineManager.segmentManager.splitItem(
          currentTime,
          selectedSegment.value.id,
        );
        selectedSegment.value = timelineManager.segmentManager.getSegmentsByTime(currentTime, 2)[0]
      }
    };

    function callbackReportMovingEdge(prevPosition: number, newPosition: number,edge: 'start' | 'end'){

      let [a,b] = timelineManager.segmentManager.getSegmentsByTime(prevPosition, 3)
      if(!b){ // if the edge do not share the same timecode, either take the next or previous item
        if(edge=='start') b = timelineManager.segmentManager.getPrevSegment(a)
        else b = timelineManager.segmentManager.getNextSegment(a)
      }
      timelineManager.items.update([{id:b.id , start: newPosition},{id:a.id , end: newPosition}])
    }

    function callbackReportSplitting(id: number) {
      const splittedSegment = timelineManager.items.get(id);

      if (splittedSegment.group == 3) return; // if the event emited from splittig the third row, don't split again

      const targetSegment = timelineManager.segmentManager.getSegmentsByTime(
        splittedSegment.start,
        3,
      )[0];

      timelineManager.segmentManager.splitItem(
        splittedSegment.start,
        targetSegment.id,
      );
    }

    function callbackReportFusion(tc: number,newItem: any){
      if(newItem.group == 3) return
      const segments = timelineManager.segmentManager.getSegmentsByTime(tc,3)
      timelineManager.segmentManager.fusionItems(segments)
    }

    function doubleClickCallback(event) {
        // open the segment modal
        const segment = timelineManager.segmentManager.getSegmentsByTime(event.time, event.group)[0]
        if(segment.group == 1) return // use transcription to annotate those segments
        // if(segment.start == 0 && segment.end == timelineManager.video.getDuration()) return
        switch (segment.group) {
          case 2:
            currentZone.value = DisplayZone.SPAN_MODAL_LEFT
            break;
          case 3:
            currentZone.value = DisplayZone.SPAN_MODAL_RIGHT
            break;
          default:
            currentZone.value = undefined
            break;
        }
        segmentForm.value.open(toMs(segment))
    }

    function hasOnlyOneEdgeHasBeenMoved(item: Segment){
      const refItem : Segment = toMs(timelineManager.items.get(item.id)) // the item in the dataset with original start and end
      const msItem = toMs(item)
      if(!refItem || !msItem){
        throw Error('Error') }
      return !( (refItem.start != msItem.start && refItem.end != msItem.end) || (refItem.start == msItem.start && refItem.end == msItem.end) )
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
            timelineManager = useTimeline({
              items: extractVideoSegments(block),
              shortcuts:{
                "s": splitOverride
              },
              options:{
                multiselect: false,
                itemsAlwaysDraggable: false,
                editable: { remove: true, updateTime:true, overrideItems: false },
                onMoving: (item, callback)=>{
                    if( ( toMs(selectedSegment.value).start !=  (item.start as Date).getTime() && toMs(selectedSegment.value).end != (item.end as Date).getTime() ) || selectedSegment.value.id != item.id ){
                      return callback(null)
                    }
                    return callback(item)
                },
                onMove: (item, callback) => {
                    if(!selectedSegment.value) return callback(null)
                    if(!hasOnlyOneEdgeHasBeenMoved(item)){
                      return callback(null)
                    }
                    try{
                      const edge  = toMs(selectedSegment.value).start != toMs(item).start ? "start" : "end"
                      if( !checkIfNewPositionIsValid(toMs(item),toMs(selectedSegment.value), edge ) ){
                        callback(null)
                      }
                      else {
                        callbackAvoidOverlapping(toMs(item),edge)
                        callback(item)
                        callbackReportMovingEdge(edge == "start" ? toMs(selectedSegment.value).start : toMs(selectedSegment.value).end, edge == "start" ? (item.start as Date).getTime() : (item.end as Date).getTime(),edge)
                        const segment = toMs(timelineManager.items.get(item.id))
                        selectedSegment.value = segment
                      }
                    }
                    catch(e){
                      console.warn('Incorrect modification of timeline item.\n The original error : ', e)
                      callback(null)
                      }
                },
                onRemove : (item,callback) =>  {
                  if(item.end && item.group == 2){
                    const items = timelineManager.segmentManager.getSegmentsByTime((item.end as Date).getTime(), item.group)
                    timelineManager.segmentManager.fusionItems(items)
                  }
                  callback(null)
                }
              }
            });
            timelineManager.on('split', callbackReportSplitting);
            timelineManager.on('fusion',callbackReportFusion)
            timelineManager.on('select', (event) => {
              const segmentId = event.items[0];
              if(!segmentId) return
              const segment = timelineManager.items.get(segmentId);
              selectedSegment.value = segment;
            });
            timelineManager.on('doubleClick', (event) => {
              doubleClickCallback(event)
            })
            annotationRegister(
              'timeline',
              {
                formatForSave: (locals,block,meta)=>{
                  if(block){
                    const patched = _.cloneDeep(block)

                    patched.localisation[0].sublocalisations.localisation = convertDatasetToAmalia(timelineManager.items)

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


    function createSegment(segment){
      segment.content = Object.values(segment.plugins).find(plugin=>plugin.length)[0].label
      timelineManager.items.update(segment)
    }




    return {
      player,
      segmentForm,
      createSegment,
      currentZone,
    };
  },
});
