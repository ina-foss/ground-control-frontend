import type TimelineManager from "~/utils/vis-timeline/timeline-manager"

export function createTimelineHelper(TM: TimelineManager) {
  const getFocusedItem = () => {
    const id = TM.timeline.getSelection()[0]
    return id ? TM.items.get(id) as Segment : undefined
  }

  const getPlayHeadTime = () : Date | undefined => {
      const playHead = TM.timeline.getCustomTime('playhead');
      return playHead ? playHead : undefined
  }

  return { getFocusedItem, getPlayHeadTime }
}

export type TimelineHelper = ReturnType<typeof createTimelineHelper>
