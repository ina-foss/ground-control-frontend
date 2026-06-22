export function convertDatasetToAmalia(visSegments: Segment[]): AmaliaSegment[] {
  return visSegments.map(segment => ({
    tclevel: 1,
    tcin: toMs(segment).start,
    tcout: toMs(segment).end,
    data: {
      id: segment.id,
      group: segment.group,
      plugins: segment.plugins,
      content: segment.content
    }
  }))
}

export function convertAmaliaToDataset(amaliaSegments: AmaliaSegment[]): (Segment | undefined)[] {
  return amaliaSegments.map(amaliaSegment => {
    if(amaliaSegment.tcin == undefined || amaliaSegment.tcout == undefined) return undefined
    return {
    start: amaliaSegment.tcin,
    end: amaliaSegment.tcout,
    ...amaliaSegment.data,
    }
  })
}

export function extractVideoSegments(block){
  if(!block) return []
  const result = convertAmaliaToDataset(block.localisation[0].sublocalisations.localisation)
  return result
}

export function toMs(segment:Segment | null){
  if(!segment || segment.start == undefined || segment.end == undefined) return null
  return {
    ...segment,
    start: typeof segment?.start === 'number' ? segment.start :segment.start.getTime(),
    end: typeof segment?.end === 'number' ? segment.end :segment.end.getTime(),
  }
}
