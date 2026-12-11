import { describe, it, expect, vi, beforeEach } from 'vitest'
import { VideoSync } from '../../app/utils/vis-timeline/video-sync'

describe('VideoSync.playRange', () => {
  let currentS = 0
  let emitTimeChange: () => void
  type TimelineProps = { item?: unknown, what?: string, id?: string, time: Date }
  let onTimelineMouseDown: (props: TimelineProps) => void
  const handlers: Record<string, (props: TimelineProps) => void> = {}
  const mediaPlayerElement = {
    getMediaPlayer: () => ({}),
    beginSeekDrag: vi.fn(),
    seekDragTo: vi.fn(),
    endSeekDrag: vi.fn(),
    eventEmitter: { addListener: (_: string, cb: () => void) => { emitTimeChange = cb } },
  }
  const video = {
    getPlayers: () => [{ mediaPlayerElement }],
    callSeek: () => currentS,
    updateCurrentTc: vi.fn(),
    onPlay: vi.fn(),
    onPause: vi.fn(),
  }
  const timeline = {
    addCustomTime: vi.fn(),
    setCustomTimeTitle: vi.fn(),
    setCustomTime: vi.fn(),
    on: (event: string, cb: typeof onTimelineMouseDown) => {
      handlers[event] = cb
      if (event === 'mouseDown') onTimelineMouseDown = cb
    },
  }
  const at = (seconds: number) => { currentS = seconds; emitTimeChange() }

  let sync: VideoSync
  beforeEach(() => {
    vi.clearAllMocks()
    currentS = 0
    sync = new VideoSync(null, timeline as never, {} as VideoElements, video as never)
  })

  it('seeks to the start and plays', () => {
    sync.playRange(10_000, 20_000)
    expect(video.updateCurrentTc).toHaveBeenCalledWith(10)
    expect(video.onPlay).toHaveBeenCalled()
  })

  it('pauses once the end is reached', () => {
    sync.playRange(10_000, 20_000)
    at(10); at(15)
    expect(video.onPause).not.toHaveBeenCalled()
    at(20.2)
    expect(video.onPause).toHaveBeenCalledTimes(1)
    at(20.4)
    expect(video.onPause).toHaveBeenCalledTimes(1)
  })

  it('ignores the stale time reported before the seek', () => {
    currentS = 50
    sync.playRange(10_000, 20_000)
    at(50); at(10); at(20.1)
    expect(video.onPause).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['past the end', 45],
    ['before the start', 2],
  ])('cancels the auto pause when the user seeks %s', (_, seconds) => {
    sync.playRange(10_000, 20_000)
    at(12); at(seconds)
    at(10); at(20.1)
    expect(video.onPause).not.toHaveBeenCalled()
  })

  it('cancels the auto pause on a click on the axis', () => {
    sync.playRange(10_000, 20_000)
    at(12)
    onTimelineMouseDown({ what: 'axis', time: new Date(15_000) })
    at(20.1)
    expect(video.onPause).not.toHaveBeenCalled()
  })

  it('keeps the auto pause on a click elsewhere in the timeline', () => {
    sync.playRange(10_000, 20_000)
    at(12)
    onTimelineMouseDown({ what: 'background', time: new Date(15_000) })
    at(20.1)
    expect(video.onPause).toHaveBeenCalledTimes(1)
  })

  describe('seek drag gesture', () => {
    it('does not pause on a plain click on the axis', () => {
      handlers.mouseDown({ what: 'axis', time: new Date(15_000) })
      handlers.mouseUp({ what: 'axis', time: new Date(15_000) })
      expect(mediaPlayerElement.beginSeekDrag).toHaveBeenCalledTimes(1)
      expect(mediaPlayerElement.seekDragTo).not.toHaveBeenCalled()
      expect(mediaPlayerElement.endSeekDrag).toHaveBeenCalledWith(15)
    })

    it('scrubs while dragging on the axis and closes the gesture on release', () => {
      handlers.mouseDown({ what: 'axis', time: new Date(15_000) })
      handlers.mouseMove({ what: 'axis', time: new Date(18_000) })
      handlers.mouseUp({ what: 'axis', time: new Date(21_000) })
      expect(mediaPlayerElement.seekDragTo).toHaveBeenCalledWith(18)
      expect(mediaPlayerElement.endSeekDrag).toHaveBeenCalledTimes(1)
      expect(mediaPlayerElement.endSeekDrag).toHaveBeenCalledWith(21)
    })

    it('closes the gesture when the playhead bar is released', () => {
      handlers.timechange({ id: 'playhead', time: new Date(30_000) })
      handlers.timechanged({ id: 'playhead', time: new Date(32_000) })
      expect(mediaPlayerElement.seekDragTo).toHaveBeenCalledWith(30)
      expect(mediaPlayerElement.endSeekDrag).toHaveBeenCalledWith(32)
      expect(video.updateCurrentTc).not.toHaveBeenCalled()
    })

    it('ignores another custom time bar', () => {
      handlers.timechange({ id: 'other', time: new Date(30_000) })
      handlers.timechanged({ id: 'other', time: new Date(32_000) })
      expect(mediaPlayerElement.seekDragTo).not.toHaveBeenCalled()
      expect(mediaPlayerElement.endSeekDrag).not.toHaveBeenCalled()
    })
  })
})
