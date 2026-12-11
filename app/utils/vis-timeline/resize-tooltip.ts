/**
 * Resize interaction helper. While resizing a segment (dragging an edge) it:
 *  - shows a preview image + the edge timecode, the segment duration and the delta
 *  - snaps the edge to whole seconds, neighbour segment edges and the playhead
 *  - draws a vertical alignment guide at the snapped position
 *  - flags overlapping positions in red
 *  - with Alt held, switches to precision mode (edge moves 5x slower, no snap)
 */

import type {DataSet} from 'vis-data'
import { formatTimeDetailed } from '~/utils/utils.js';
import { SegmentManager } from './segment-manager';
import { Timeline } from 'vis-timeline/standalone';
import _ from 'lodash'
import './resize-tooltip.css'

const PREVIEW_IMAGE = 'https://placehold.co/600x400.png';
const PRECISION_FACTOR = 0.2;  // Alt held -> edge moves 5x slower than the mouse
const SNAP_PX = 8;             // magnetism radius in pixels
const SECOND_MS = 1000;
const PLAYHEAD_ID = 'playhead'; // custom-time id used by VideoSync

type SnapInfo = { value: number, snapped: boolean, type: string | null };

export default class ResizeTooltip {

    public timeline: Timeline
    public items:  DataSet<Segment,"id">
    public segmentManager: SegmentManager
    public popup: HTMLDivElement
    public guide: HTMLDivElement
    public tcLabel: Element | null
    public durLabel: Element | null
    public deltaLabel: Element | null
    public lastMouse: {x:number, y:number}
    public altKey: boolean
    public dragId: number | null
    public original: any
    public acc: any
    public prevRaw: any

    public thumbnailBaseUrl: string
    public thumbnailUrl: string = PREVIEW_IMAGE

    store = storeToRefs(useRefreshStore())

    private readonly onMouseMove = (e: MouseEvent) => {
        this.lastMouse = { x: e.pageX, y: e.pageY };
        this.altKey = e.altKey;
        if (this.dragId !== null) {
            this.position();
        }
    };
    private readonly onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Alt') this.altKey = true; };
    private readonly onKeyUp = (e: KeyboardEvent) => { if (e.key === 'Alt') this.altKey = false; };
    private readonly onPointerEnd = () => this.end();
    private redrawTimeout?: ReturnType<typeof setTimeout>;


   constructor(timeline:Timeline , items : DataSet<Segment,"id">, segmentManager: SegmentManager, thumbnailUrlFromAmalia?: string) {
        this.timeline = timeline;
        this.items = items;
        this.segmentManager = segmentManager;
        this.popup = this.createPopup();
        this.guide = this.createGuide();
        this.thumbnailBaseUrl = this.store.getProject.value.media?.player_parameters?.thumbnail_base_url as string
        this.tcLabel = this.popup.querySelector('.resize-tooltip-tc');
        this.durLabel = this.popup.querySelector('.resize-tooltip-dur');
        this.deltaLabel = this.popup.querySelector('.resize-tooltip-delta');
        this.lastMouse = { x: 0, y: 0 };
        this.altKey = false;
        this.dragId = null;
        this.original = null;
        this.acc = null;      // accumulated (intended) edge positions
        this.prevRaw = null;  // raw mouse-based edges from the previous frame

        if(thumbnailUrlFromAmalia == undefined ){
          console.warn(thumbnailUrlFromAmalia)
          throw new Error('error from thumnail, value :', thumbnailUrlFromAmalia)
        }
        this.thumbnailUrl = thumbnailUrlFromAmalia

        this.updateThumbnailUrl(this.popup,null,PREVIEW_IMAGE)

        this.init()
        this.redrawTimeout = setTimeout(()=>{
          this.timeline.redraw() // redraw the timeline after initialization has been completed
        }, 200)

    }

    getAndStoreThumbnailUrl(){
        fetch(this.thumbnailBaseUrl)
          .then((response)=> response.text())
          .then((url)=>this.thumbnailUrl = url)
          .catch((e)=>console.warn(e))
    }


    createPopup() {
        const el = document.createElement('div');
        el.className = 'resize-tooltip';
        el.style.display = 'none';
        el.innerHTML = `
            <img class="resize-tooltip-img" src="" alt="thumbnail" loading="eager" >
            <div class="resize-tooltip-tc"></div>
            <div class="resize-tooltip-meta">
                <span class="resize-tooltip-dur"></span>
                <span class="resize-tooltip-delta"></span>
            </div>
            <div class="resize-tooltip-hint">⌁ Précision ×5 (Alt)</div>
        `;
        document.body.appendChild(el);
        return el;
    }

    createGuide() {
        const el = document.createElement('div');
        el.className = 'snap-guide';
        el.style.display = 'none';
        const center = this.timeline.dom?.center;
        (center || document.body).appendChild(el);
        return el;
    }

    init() {

        document.addEventListener('mousemove', this.onMouseMove);

        document.addEventListener('keydown', this.onKeyDown);
        document.addEventListener('keyup', this.onKeyUp);
        // Capture phase: vis-timeline (Hammer.js) stops propagation of the drag's
        // mouseup, so a bubble-phase listener would never fire and the popup would
        // stay open. Capture runs before that.
        document.addEventListener('mouseup', this.onPointerEnd, true);
        document.addEventListener('pointerup', this.onPointerEnd, true);


        // onMoving fires continuously during a drag/resize with the live edges.
        this.timeline.setOptions({
            onMoving: (item, callback) => {
                this.handleMoving(item);
                callback(item);
            }
        });

    }

    /**
     * Remove every global listener and DOM node this tooltip added.
     */
    destroy() {
        clearTimeout(this.redrawTimeout);
        document.removeEventListener('mousemove', this.onMouseMove);
        document.removeEventListener('keydown', this.onKeyDown);
        document.removeEventListener('keyup', this.onKeyUp);
        document.removeEventListener('mouseup', this.onPointerEnd, true);
        document.removeEventListener('pointerup', this.onPointerEnd, true);
        this.popup?.remove();
        this.guide?.remove();
    }

    updateThumbnailUrl(popupElement: HTMLDivElement, tc: number | null, thumbnailUrl?: string){

      if(!popupElement || !thumbnailUrl ) return


      const roundedTc = Number.parseFloat((tc/1000).toFixed(2))


      let newThumbnailUrl
      if(tc != null) newThumbnailUrl = `${thumbnailUrl}/?width=320&start=${roundedTc}`
      else newThumbnailUrl = thumbnailUrl

      fetch(newThumbnailUrl, { method: 'GET'})
        .then((res) => res.blob())
        .then((blob) => {
          const objectUrl = URL.createObjectURL(blob);
          const popupImageEl = popupElement.getElementsByClassName('resize-tooltip-img').item(0)
          if(popupImageEl) popupImageEl.setAttribute('src', objectUrl)
      });

    }

    private throttledUpdate =  _.throttle(this.updateThumbnailUrl,150)

    handleMoving(item) {
        // Raw, mouse-driven edges that vis recomputes from the drag start each frame.
        const rawStart = new Date(item.start).getTime();
        const rawEnd = new Date(item.end).getTime();
        const group = item.group !== undefined ? item.group : this.items.get(item.id)?.group;

        // New drag: capture the original edges and seed the accumulators.
        if (this.dragId !== item.id) {
            const orig = this.items.get(item.id);
            this.original = orig
                ? { start: new Date(orig.start).getTime(), end: new Date(orig.end).getTime() }
                : { start: rawStart, end: rawEnd };
            this.acc = { start: rawStart, end: rawEnd };
            this.prevRaw = { start: rawStart, end: rawEnd };
            this.dragId = item.id;
        }

        // Integrate this frame's mouse delta with a factor: 1 normally, 0.2 with
        // Alt (precision). Accumulating deltas means toggling Alt mid-drag never
        // jumps — only the speed changes from that point on.
        const factor = this.altKey ? PRECISION_FACTOR : 1;
        this.acc.start += (rawStart - this.prevRaw.start) * factor;
        this.acc.end += (rawEnd - this.prevRaw.end) * factor;
        this.prevRaw = { start: rawStart, end: rawEnd };

        const movedStart = Math.abs(this.acc.start - this.original.start) > 0.5;
        const movedEnd = Math.abs(this.acc.end - this.original.end) > 0.5;

        const {start,end,snapInfo} = this.updateSnap(movedStart,movedEnd,this.acc.start,this.acc.end,item,group)

        item.start = start;
        item.end = end;

        if (snapInfo) {
            this.showGuide(snapInfo.value, snapInfo.type);
        } else {
            this.hideGuide();
        }

        // Pure move (both edges shift): not a resize, don't show the tooltip.
        if (movedStart && movedEnd) {
            this.hide();
            return;
        }

        const edgeMs = movedStart ? start : end;
        const originalEdge = movedStart ? this.original.start : this.original.end;
        const delta = edgeMs - originalEdge;
        const overlap = this.segmentManager.checkOverlap({ id: item.id, group, start, end });

        this.tcLabel.textContent = formatTimeDetailed(Math.max(0, edgeMs));
        this.durLabel.textContent = `Durée ${formatTimeDetailed(Math.max(0, end - start))}`;
        this.deltaLabel.textContent = `${delta >= 0 ? '+' : '−'}${(Math.abs(delta) / 1000).toFixed(2)}s`;


        this.popup.classList.toggle('resize-tooltip--precise', this.altKey);
        this.popup.classList.toggle('resize-tooltip--overlap', overlap);

        // throttle the thumbail update to prevent request overflow
        this.throttledUpdate(this.popup,movedStart ? start : end,this.thumbnailUrl)

        this.popup.style.display = 'block';
        this.position();
    }

    updateSnap(
        movedStart: boolean,
        movedEnd: boolean,
        start: number,
        end: number,
        item: Segment,
        group: number,
    ): { start: number, end: number, snapInfo: SnapInfo | null } {
        // Precision mode (Alt): no snapping, round to whole ms for clean values.
        if (this.altKey) {
            return { start: Math.round(start), end: Math.round(end), snapInfo: null };
        }

        // Nothing moved: pass through unchanged.
        if (!movedStart && !movedEnd) {
            return { start, end, snapInfo: null };
        }

        // Both edges moved: snap the start, shift the end by the same correction.
        if (movedStart && movedEnd) {
            const snap = this.snapEdge(start, group, item.id);
            const correction = snap.value - start;
            return { start: snap.value, end: end + correction, snapInfo: snap.snapped ? snap : null };
        }

        // Only the start moved.
        if (movedStart) {
            const snap = this.snapEdge(start, group, item.id);
            const newStart = Math.min(snap.value, end - 1);
            return { start: newStart, end, snapInfo: snap.snapped && newStart === snap.value ? snap : null };
        }

        // Only the end moved.
        const snap = this.snapEdge(end, group, item.id);
        const newEnd = Math.max(snap.value, start + 1);
        return { start, end: newEnd, snapInfo: snap.snapped && newEnd === snap.value ? snap : null };
    }

    /**
     * Snap a time value to the nearest second, neighbour edge or playhead within
     * tolerance. Returns { value, snapped, type }.
     */
    snapEdge(value, group, itemId) {
        const targets = [
            { time: Math.round(value / SECOND_MS) * SECOND_MS, type: 'second' }
        ];

        const playhead = this.playheadMs();
        if (playhead !== null) {
            targets.push({ time: playhead, type: 'playhead' });
        }

        const neighbours = this.items.get({
            filter: (it) => it.group === group && it.id !== itemId
        });
        for (const n of neighbours) {
            targets.push({ time: new Date(n.start).getTime(), type: 'neighbour' });
            targets.push({ time: new Date(n.end).getTime(), type: 'neighbour' });
        }

        let best = { value, snapped: false, type: null };
        let bestDist = this.toleranceMs();
        for (const t of targets) {
            const d = Math.abs(t.time - value);
            if (d < bestDist) {
                bestDist = d;
                best = { value: t.time, snapped: true, type: t.type };
            }
        }
        return best;
    }

    playheadMs() {
        try {
            const t = this.timeline.getCustomTime(PLAYHEAD_ID);
            return t ? t.valueOf() : null;
        } catch {
            return null;
        }
    }

    toleranceMs() {
        const win = this.timeline.getWindow();
        const width = this.timeline.dom?.center?.clientWidth || 1000;
        const msPerPx = (win.end.valueOf() - win.start.valueOf()) / width;
        return SNAP_PX * msPerPx;
    }

    /** Convert a time (ms) to an x pixel inside the timeline center panel. */
    timeToPixel(timeMs) {
        const win = this.timeline.getWindow();
        const startMs = win.start.valueOf();
        const endMs = win.end.valueOf();
        const width = this.timeline.dom?.center?.clientWidth || 0;
        if (!width || endMs <= startMs) {
            return null;
        }
        return ((timeMs - startMs) / (endMs - startMs)) * width;
    }

    showGuide(timeMs, type) {
        const x = this.timeToPixel(timeMs);
        if (x === null) {
            this.hideGuide();
            return;
        }
        this.guide.className = `snap-guide snap-guide--${type}`;
        this.guide.style.left = `${x}px`;
        this.guide.style.display = 'block';
    }

    hideGuide() {
        this.guide.style.display = 'none';
    }

    position() {
        // Position the tooltip above the moving segment when the mouse is too close to the bottom edge of the screen view
        if (window.innerHeight - this.lastMouse.y < this.popup.offsetHeight + 16) {
            this.popup.style.top = `${this.lastMouse.y - this.popup.offsetHeight - 24}px`
        }
        else this.popup.style.top = `${this.lastMouse.y + 16}px`;
        this.popup.style.left = `${this.lastMouse.x + 16}px`;
    }

    end() {
        this.dragId = null;
        this.original = null;
        this.acc = null;
        this.prevRaw = null;
        this.hide();
        this.hideGuide();
    }

    hide() {
        this.popup.style.display = 'none';
    }
}
