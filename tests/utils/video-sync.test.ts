import { describe, it, expect, vi, beforeEach } from 'vitest'
import { VideoSync } from '../../app/utils/vis-timeline/video-sync'

describe('VideoSync.playRange', () => {
  let currentS = 0
  let emitTimeChange: () => void
  let onTimelineMouseDown: (props: { item?: unknown, what?: string, time: Date }) => void
  const video = {
    getPlayers: () => [{
      mediaPlayerElement: {
        getMediaPlayer: () => ({}),
        beginSeekDrag: vi.fn(),
        seekDragTo: vi.fn(),
        eventEmitter: { addListener: (_: string, cb: () => void) => { emitTimeChange = cb } },
      },
    }],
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
})
