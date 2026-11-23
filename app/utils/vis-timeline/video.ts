import type TimelinePlugin from '~/utils/vis-timeline/timeline-plugin';
import _ from 'lodash'
import { formatTimeDetailed } from '~/utils/utils'


export function convertDatasetToAmalia(visSegments: Segment[], plugins: TimelinePlugin): AmaliaSegment[] {
  return visSegments.map(segment => ({
    tclevel: 1,
    tcin: toS(toMs(segment)?.start) ,
    tcout: toS(toMs(segment)?.end),
    data: {
      ..._.omit(segment, ['start', 'end']),
    }
  }))
}

export function convertAmaliaToDataset(amaliaSegments: AmaliaSegment[], plugins: TimelinePlugin): (Partial<Segment> | undefined)[] {
  return amaliaSegments.map(amaliaSegment => {
    if(amaliaSegment.tcin == undefined || amaliaSegment.tcout == undefined) return undefined
    return {
    start: amaliaSegment.tcin * 1000,
    end: amaliaSegment.tcout * 1000,
    ...amaliaSegment.data,
    title: amaliaSegment.data.label ||
      amaliaSegment.data.content ||
      `IN ${formatTimeDetailed(Math.round(amaliaSegment.tcin * 1000))} — OUT ${formatTimeDetailed(Math.round(amaliaSegment.tcout * 1000))}`,
    group: amaliaSegment.data.group,
    }
  })
}

export function extractVideoSegments(block, plugins: TimelinePlugin){
  if(!block) return []
  const result = convertAmaliaToDataset(block.localisation[0].sublocalisations.localisation, plugins)
  return result
}

/**
 * @brief Convert a segment's `start` and `end` to millisecond.
 * Since vis-timeline internally convert both `start` and `end` to `Date` object,
 * this util function allow to manipulate a segment that have numeric properties
**/
export function toMs(segment?:Segment | null){
  if(!segment || segment.start == undefined || segment.end == undefined) return null
  return {
    ...segment,
    start: typeof segment?.start === 'number' ? segment.start :segment.start.getTime(),
    end: typeof segment?.end === 'number' ? segment.end :segment.end.getTime(),
  }
}

function toS(msTime: number | undefined) {
  if(msTime != undefined) return msTime / 1000
}
