import type TimelineManager from "~/utils/vis-timeline/timeline-manager"

export function createTimelineHelper(TM: TimelineManager) {
  const getFocusedItem = () => {
    const id = TM.timeline.getSelection()[0]
    return id ? TM.items.get(id) as Segment : undefined
  }

  return { getFocusedItem }
}

export type TimelineHelper = ReturnType<typeof createTimelineHelper>
