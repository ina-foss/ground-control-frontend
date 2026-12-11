export class SegmentNotFoundError extends Error {
  constructor(timecodeMs: any) {
    super(`Timeline segment not found at timecode ${timecodeMs}`)
    this.name = "SegmentNotFoundError"
  }
}
