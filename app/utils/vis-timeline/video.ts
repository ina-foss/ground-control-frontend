export function convertDatasetToAmalia(visSegments: Segment[]): AmaliaSegment[] {
  return visSegments.map(segment => ({
    tclevel: 1,
    tcin: segment.start,
    tcout: segment.end,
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
