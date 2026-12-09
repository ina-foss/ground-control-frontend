/**
 * Video and timeline synchronization
 */

import type AmaliaPlayerService from '~/services/amalia-player-service.js';
import { formatTimeDetailed } from '../utils';
import type {Timeline, TimelineEventPropertiesResult} from "vis-timeline/standalone"
import { EventEmitter } from "events"

// player time updates are coarse: margin used to tell "reached the end" from "seeked away"
const RANGE_TOLERANCE_MS = 1000

type PlaybackRange = {
  start: number,
  end: number,
  armed: boolean,
  snapToEnd: boolean
}

export class VideoSync extends EventEmitter {

  public elements: VideoElements
  public timeline: Timeline
  public video: AmaliaPlayerService
  public playheadId: string
  public mediaPlayerElement: any
  public mediaPlayer : any
  private eventEmitter : any
  // range played by playRange(), paused automatically at its end
  private playbackRange: PlaybackRange | null = null
  private readonly onTimeUpdateBound = () => this.onTimeUpdate()
  private readonly onTimelineMouseDownBound = (props: TimelineEventPropertiesResult) => this.onTimelineMouseDown(props)
  private readonly onTimelineTimeChangeBound = (props: TimelineEventPropertiesResult) => this.onTimelimeChange(props)
  private readonly onTimelineMouseUpBound = (props:TimelineEventPropertiesResult) => this.onTimelineMouseUp(props)
  private readonly onTimelineMouseMoveBound = (props: TimelineEventPropertiesResult) => this.onTimelineMouseMove(props)
  private readonly onWindowPointerUpBound = (event: PointerEvent) => this.onWindowPointerUp(event)
  private readonly onTimelineTimeChangedBound = (props: { id: string | number; time: Date }) => {
  if (props.id !== this.playheadId) return

  this.playbackRange = null
  // closes the gesture opened by seekDragTo on 'timechange': exact seek, then playback resumes
  this.mediaPlayerElement.endSeekDrag(props.time.getTime() / 1000)
}

  public axisDrag = false
  private moveableBeforeAxisDrag: boolean | null = null


    constructor(_,timeline, elements : VideoElements,video: AmaliaPlayerService) {
        super()
        this.video = video
        this.timeline = timeline;
        this.elements = elements;
        this.playheadId = 'playhead';
        this.init()
    }

    init() {
        const players = this.video.getPlayers()
        this.timeline.addCustomTime(0, this.playheadId);
        this.timeline.setCustomTimeTitle('Position lecture', this.playheadId);
        this.mediaPlayerElement = players[0]?.mediaPlayerElement
        this.mediaPlayer = this.mediaPlayerElement.getMediaPlayer()
        this.eventEmitter = players[0]?.mediaPlayerElement?.eventEmitter
        this.eventEmitter?.addListener('ina.player.TIME_CHANGE', this.onTimeUpdateBound)

        // this.video.addEventListener('loadedmetadata', () => this.onMetadataLoaded());

        this.timeline.on('mouseDown', this.onTimelineMouseDownBound);
        this.timeline.on('mouseUp', this.onTimelineMouseUpBound);
        this.timeline.on('mouseMove', this.onTimelineMouseMoveBound)
        this.timeline?.on('timechange', this.onTimelineTimeChangeBound)
        this.timeline.on('timechanged', this.onTimelineTimeChangedBound);

    }

    destroy() {
        this.eventEmitter?.removeListener?.('ina.player.TIME_CHANGE', this.onTimeUpdateBound)
        this.timeline.off('mouseDown', this.onTimelineMouseDownBound);
        this.timeline.off('mouseUp', this.onTimelineMouseUpBound);
        this.timeline.off('mouseMove', this.onTimelineMouseMoveBound);
        this.setPanLocked(false)
        window.removeEventListener('pointerup', this.onWindowPointerUpBound)
        this.timeline?.off('timechange', this.onTimelineTimeChangeBound)
        this.timeline.off('timechanged', this.onTimelineTimeChangedBound);
        try { this.timeline?.removeCustomTime(this.playheadId) } catch { /* already gone */ }
    }

    onTimelineMouseDown(event: TimelineEventPropertiesResult){
      if(event.what == 'axis'){
        this.playbackRange = null
        this.axisDrag = true
        // dragging on the axis scrubs the playhead instead of panning the timeline
        this.setPanLocked(true)
        window.addEventListener('pointerup', this.onWindowPointerUpBound)
        this.timeline.setCustomTime(event.time, this.playheadId)
        // arms the gesture only: the player pauses on the first move, a plain click never pauses
        this.mediaPlayerElement.beginSeekDrag()
      }
    }

    onTimelineMouseMove(event: TimelineEventPropertiesResult ){
      if(this.axisDrag){
          this.timeline.setCustomTime(event.time,this.playheadId)
          this.mediaPlayerElement.seekDragTo(event.time.getTime()/1000)
      }
    }

    onTimelimeChange(event: TimelineEventPropertiesResult & { id?: string | number }){
      if (event.id !== this.playheadId) return
      this.mediaPlayerElement.seekDragTo(event.time.getTime()/1000)
    }

    onTimelineMouseUp(event: TimelineEventPropertiesResult){
      this.endAxisDrag(event.time)
    }

    // reset the timeline behaviour if the pointerUp event happened out of the timeline
    private onWindowPointerUp(event: PointerEvent) {
      if (!this.axisDrag) return
      this.endAxisDrag(this.timeline.getEventProperties(event).time)
    }

    private endAxisDrag(time: Date) {
      if (!this.axisDrag) return
      this.axisDrag = false
      window.removeEventListener('pointerup', this.onWindowPointerUpBound)
      this.setPanLocked(false)
      this.mediaPlayerElement.endSeekDrag(time.getTime()/1000)
    }

    /**
     * @brief Lock/unlock horizontal and vertical timeline dragging.
     */
    private setPanLocked(locked: boolean) {
      this.setVerticalDragAllowed(!locked)
      const rangeOptions = (this.timeline as any).range?.options
      if (!rangeOptions) return
      if (locked) {
        if (this.moveableBeforeAxisDrag === null) this.moveableBeforeAxisDrag = rangeOptions.moveable
        rangeOptions.moveable = false
        rangeOptions.verticalScroll = false
      }
      else if (this.moveableBeforeAxisDrag !== null) {
        rangeOptions.moveable = this.moveableBeforeAxisDrag
        this.moveableBeforeAxisDrag = null
      }
    }

    private setVerticalDragAllowed(allowed: boolean) {
      const touch = (this.timeline as any).touch
      if (touch) touch.allowDragging = allowed
    }


    onTimeUpdate() {
        const currentTime = this.video.callSeek()
        const currentMs = currentTime * 1000;
        this.timeline.setCustomTime(currentMs, this.playheadId);
        this.stopAtRangeEnd(currentMs)
        this.emit('playheadTimeUpdate', currentMs)
        // this.elements.currentTime.textContent = formatTimeDetailed(currentMs);
    }

    /**
     * @brief Play `[startMs, endMs]` then pause. Seeking outside the range cancels the auto pause.
     */
    playRange(startMs: number, endMs: number, snapToEnd = false) {
      if (startMs === endMs) {
          this.playbackRange = null
          this.video.onPause()
          this.video.updateCurrentTc(endMs / 1000)
          return
      }

      this.playbackRange = {
          start: startMs,
          end: endMs,
          armed: false,
          snapToEnd
      }

      this.video.updateCurrentTc(startMs / 1000)
      this.video.onPlay()
  }

  private stopAtRangeEnd(currentMs: number) {
    const range = this.playbackRange
    if (!range) return

    // the first updates may still report the time from before the seek
    if (!range.armed) {
        range.armed = currentMs >= range.start - RANGE_TOLERANCE_MS && currentMs < range.end
        return
    }

    if (currentMs >= range.end) {
        this.playbackRange = null

        if (currentMs <= range.end + RANGE_TOLERANCE_MS) {
            this.video.onPause()

            if (range.snapToEnd) {
                this.video.updateCurrentTc(range.end / 1000)
            }
        }
    }
    else if (currentMs < range.start - RANGE_TOLERANCE_MS) {
        this.playbackRange = null
    }
  }

    onMetadataLoaded() {
        const durationMs = this.video.duration * 1000;
        this.elements.duration.textContent = formatTimeDetailed(durationMs);

        this.timeline.setOptions({
            max: durationMs,
            end: Math.min(durationMs, 120000)
        });
    }

    onTimelineClick(props: TimelineEventPropertiesResult ) {
        if(!props.item){
          this.playbackRange = null
          this.timeline.setCustomTime(props.time, this.playheadId);
          this.video.updateCurrentTc(props.time.getTime() / 1000)
        }
    }

    getCurrentTimeMs() {
        return this.video.callSeek()
    }

    seekRelative = (seconds) => {
        const newTime = this.video.callSeek() + seconds
        this.video.updateCurrentTc(Math.max(0, Math.min(this.video.getDuration(), newTime)));
    }

    togglePlayPause() {
        if (this.video?.paused) {
            this.video.onPlay()
        } else {
            this.video.onPause();
        }
    }

}
