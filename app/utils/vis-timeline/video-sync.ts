/**
 * Video and timeline synchronization
 */

import type AmaliaPlayerService from '~/services/amalia-player-service.js';
import { formatTimeDetailed } from '../utils';
import type {Timeline, TimelineEventPropertiesResult} from "vis-timeline/standalone"

// player time updates are coarse: margin used to tell "reached the end" from "seeked away"
const RANGE_TOLERANCE_MS = 1000

type PlaybackRange = { start: number, end: number, armed: boolean }

export class VideoSync {

  public elements: VideoElements
  public timeline: Timeline
  public video: AmaliaPlayerService
  public playheadId: string
  public mediaPlayer : any
  private eventEmitter : any
  // range played by playRange(), paused automatically at its end
  private playbackRange: PlaybackRange | null = null
  private readonly onTimeUpdateBound = () => this.onTimeUpdate()
  private readonly onTimelineClickBound = (props: TimelineEventPropertiesResult) => this.onTimelineClick(props)
  private readonly onTimelineTimeChangedBound = (props: { id: string | number; time: Date }) => {
  if (props.id !== this.playheadId) return

  this.playbackRange = null
  this.video.updateCurrentTc(props.time.getTime() / 1000)
}


    constructor(_,timeline, elements : VideoElements,video: AmaliaPlayerService) {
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
        this.mediaPlayer = players[0]?.mediaPlayerElement?.getMediaPlayer()
        this.eventEmitter = players[0]?.mediaPlayerElement?.eventEmitter
        this.eventEmitter?.addListener('ina.player.TIME_CHANGE', this.onTimeUpdateBound)

        // this.video.addEventListener('loadedmetadata', () => this.onMetadataLoaded());

        this.timeline.on('mouseDown', this.onTimelineClickBound);
        this.timeline.on('timechanged', this.onTimelineTimeChangedBound);

    }

    destroy() {
        this.eventEmitter?.removeListener?.('ina.player.TIME_CHANGE', this.onTimeUpdateBound)
        this.timeline?.off('mouseDown', this.onTimelineClickBound)
        this.timeline?.off('timechanged', this.onTimelineTimeChangedBound)
        try { this.timeline?.removeCustomTime(this.playheadId) } catch { /* already gone */ }
    }

    onTimeUpdate() {
        const currentTime = this.video.callSeek()
        const currentMs = currentTime * 1000;
        this.timeline.setCustomTime(currentMs, this.playheadId);
        this.stopAtRangeEnd(currentMs)
        // this.elements.currentTime.textContent = formatTimeDetailed(currentMs);
    }

    /**
     * @brief Play `[startMs, endMs]` then pause. Seeking outside the range cancels the auto pause.
     */
    playRange(startMs: number, endMs: number) {
        this.playbackRange = { start: startMs, end: endMs, armed: false }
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
            if (currentMs <= range.end + RANGE_TOLERANCE_MS) this.video.onPause()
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
