/**
 * Main application: initialization and coordination
 */

import {DataSet} from 'vis-data'
import { Timeline, type TimelineOptions } from "vis-timeline/standalone"
import {createTimelineOptions, INITIAL_GROUPS} from './timeline-config';
import {SegmentManager, type SegmentManagerEvent} from './segment-manager';
// import {BusinessError, ErrorCode} from './errors.js';
// import {GroupManager} from './group-manager.js';
// import {PersistenceManager} from './persistence.js';
import {VideoSync} from './video-sync';
import AmaliaPlayerService from "~/services/amalia-player-service";
import ResizeTooltip from './resize-tooltip';
// import {QuickCreateMode} from './quick-create.js';
// import {UIController} from './ui-controller.js';
import KeyboardShortcuts from './keyboard-shortcuts';
import { EventEmitter } from "events"
import { usePlayer } from "~/composables/usePlayer";
import type {PluginAutocompleteValueDto} from "~/api/generate";

export type TimelineParameters =  {
  items?: Segment[],
  shortcuts : Record<string,()=>void> | undefined
  options: Partial<TimelineOptions>
}

type TimelineEvent = {
  "select" : [event: {items: number[], event: Event}],
  "doubleClick" : [event: any]
}

export default class TimelineManager extends EventEmitter<SegmentManagerEvent & TimelineEvent> {

  public elements: VideoElements
  public timeline: Timeline
  public groups: DataSet
  public items: DataSet<Segment,"id">
  public videoSync: VideoSync
  public video: AmaliaPlayerService
  public keyboard: KeyboardShortcuts
  public segmentManager : SegmentManager
  public resizeToolTip: ResizeTooltip
  private redrawTimeout?: ReturnType<typeof setTimeout>
  // segmentManager.emit is monkey-patched by forwardAllEvents; keep the original
  // so destroy() can restore it instead of leaving a dangling closure.
  private segmentManagerOriginalEmit?: (...args: any[]) => any
  private destroyed = false


    constructor( parameters? : TimelineParameters ) {
        super()
        this.elements = this.getElements();
        this.init(parameters)
  }

  private init( parameters? : TimelineParameters ) {
        const playerOrPromise = usePlayer()
        if( playerOrPromise instanceof Promise){
          playerOrPromise.then((instance)=> this.setupWithPlayer(instance, parameters))
        }
        else{
            this.setupWithPlayer(playerOrPromise, parameters)
        }
  }

  private setupWithPlayer( instance: AmaliaPlayerService, parameters? : TimelineParameters ) {
        // The player resolves asynchronously; if the manager was destroyed while
        // waiting (e.g. fast task switch), don't rebuild the whole graph.
        if (this.destroyed) return
        this.video = instance
        this.elements = this.getElements();
        this.initTimeline(parameters)
  }

  forwardAllEvents(source: EventEmitter, target: EventEmitter) {
    const originalEmit = source.emit.bind(source);
    this.segmentManagerOriginalEmit = originalEmit;
    source.emit = (event: string, ...args: any[]) => {
      target.emit(event, ...args); // forward to target
      return originalEmit(event, ...args); // still emit on source
    };
  }

  destroy() {
        this.destroyed = true
        clearTimeout(this.redrawTimeout)
        this.resizeToolTip?.destroy()
        this.videoSync?.destroy()
        this.keyboard?.destroy()
        if (this.segmentManager) {
          if (this.segmentManagerOriginalEmit) this.segmentManager.emit = this.segmentManagerOriginalEmit
          this.segmentManager.removeAllListeners()
        }
        try { this.timeline?.destroy() } catch (e) { console.warn('vis-timeline destroy failed', e) }
        this.items?.clear()
        this.groups?.clear()
        this.removeAllListeners()
  }


    initTimeline( parameters?: TimelineParameters,){
        const mediaDurationMs = this.video.getDuration()
        this.initDatasets(mediaDurationMs,parameters?.items);
        this.timeline = this.createTimelineElement(mediaDurationMs,parameters?.options);
        this.videoSync = new VideoSync(this.elements.video,this.timeline,this.elements,this.video);
        this.segmentManager = new SegmentManager(this.items,this.timeline,this.videoSync)
        this.initShortcuts(parameters?.shortcuts)
        this.forwardAllEvents(this.segmentManager,this)
        this.timeline.on('select',(event) =>{
          this.emit('select',event)
        })
        this.timeline.on('doubleClick', (event) => {
            // only bubble vis-timeline event which all have a 'time' property
            if (event.time) this.emit('doubleClick', event);
        })

        this.resizeToolTip = new ResizeTooltip(this.timeline, this.items,this.segmentManager)
        this.resizeToolTip.init()
        this.redrawTimeout = setTimeout(()=>{
          this.timeline.redraw() // redraw the timeline after initialization has been completed
        }, 200)

        // this.initModules();
        // this.bindcvents();
        // this.checkAutosave();
  }

    getElements() : VideoElements {
        return {
            video: document.getElementById('PLAYER'),
            container: document.getElementById('visualization'),
            currentTime: document.getElementById('current-time'),
            duration: document.getElementById('duration'),
            btnTcIn: document.getElementById('btn-tc-in'),
            btnTcOut: document.getElementById('btn-tc-out'),
            status: document.getElementById('creation-status'),
            groupSelect: document.getElementById('group-select'),
            newGroupName: document.getElementById('new-group-name'),
            segmentInfo: document.getElementById('segment-info'),
            segmentEdit: document.getElementById('segment-edit'),
            editTitle: document.getElementById('edit-title'),
            editStart: document.getElementById('edit-start'),
            editEnd: document.getElementById('edit-end')
        };
    }

    initDatasets(duration: number,alreadySavedSegnment?: Segment[]) {
        this.groups = new DataSet(INITIAL_GROUPS);
        const fillingTimelineItems = new Set(INITIAL_GROUPS.map((group)=>({id:group.id, group:group.id,start: 0, end: duration,  editable:{updateTime: group.id == 2 } })))
        if(alreadySavedSegnment?.length) alreadySavedSegnment = alreadySavedSegnment.map(segment=>  ({...segment, editable : {updateTime: segment.group == 2, remove : segment.group == 2 } }))
        this.items = new DataSet(alreadySavedSegnment?.length ? alreadySavedSegnment :  [...fillingTimelineItems.keys()]);
    }

    createTimelineElement(duration: number,options: Partial<TimelineOptions>) {
        // const checkOverlap = (item) => this.segmentManager?.checkOverlap(item) ?? false;
        const timelineOptions = createTimelineOptions(false,duration,options)
        if(!this.elements.container) throw new Error('vis-timeline could not be loaded, missing timeline container')
        return  new Timeline(
            this.elements.container,
            this.items,
            this.groups,
            timelineOptions
        );
    }

    initShortcuts(shortcuts?: Record<string,()=>void>){
    if(shortcuts){
        this.keyboard = new KeyboardShortcuts(
            shortcuts
        );
    }
  }

    initModules() {
        this.segmentManager = new SegmentManager(this.items, this.timeline);
        this.groupManager = new GroupManager(this.groups, () => this.refreshGroupSelect());
        this.persistence = new PersistenceManager(this.segmentManager, this.groups);

        this.videoSync = new VideoSync(this.elements.video, this.timeline, {
            currentTime: this.elements.currentTime,
            duration: this.elements.duration
        });

        this.quickCreate = new QuickCreateMode(this.segmentManager, this.videoSync, {
            btnTcIn: this.elements.btnTcIn,
            btnTcOut: this.elements.btnTcOut,
            status: this.elements.status
        });

        this.uiController = new UIController(this.timeline, this.items, this.segmentManager, {
            segmentInfo: this.elements.segmentInfo,
            segmentEdit: this.elements.segmentEdit,
            editTitle: this.elements.editTitle,
            editStart: this.elements.editStart,
            editEnd: this.elements.editEnd
        });

        this.videoSync.init();
        this.uiController.init();
        this.keyboard.init();
        this.persistence.startAutosave();
    }


    bindEvents() {
        this.elements.groupSelect.addEventListener('change', (e) => {
            this.selectGroup(e.target.value);
        });

        this.elements.newGroupName.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.addGroup();
            }
        });

        // Click on timeline to select group
        this.timeline.on('click', (props) => {
            if (props.group !== null && props.group !== undefined) {
                this.selectGroup(props.group);
            }
        });

        this.refreshGroupSelect();
    }

    selectGroup(groupId) {
        const id = parseInt(groupId);
        this.segmentManager.setSelectedGroup(id);
        this.elements.groupSelect.value = id;
        this.highlightSelectedGroup(id);
    }

    highlightSelectedGroup(groupId) {
        // Update group styles to show selection
        const allGroups = this.groupManager.getAll();
        const updatedGroups = allGroups.map(group => ({
            ...group,
            className: group.id === groupId ? 'selected-group' : ''
        }));
        this.groups.update(updatedGroups);
    }

    refreshGroupSelect() {
        const select = this.elements.groupSelect;
        const currentValue = select.value;

        select.innerHTML = '';

        for (const group of this.groupManager.getAll()) {
            const option = document.createElement('option');
            option.value = group.id;
            option.textContent = group.content;
            select.appendChild(option);
        }

        if (currentValue && select.querySelector(`option[value="${currentValue}"]`)) {
            this.selectGroup(currentValue);
        } else if (select.options.length > 0) {
            this.selectGroup(select.options[0].value);
        }
    }

    checkAutosave() {
        const autosave = this.persistence.checkAutosave();
        if (autosave) {
            const message = `Restaurer la session précédente du ${autosave.timestamp.toLocaleString()}?`;
            if (confirm(message)) {
                autosave.restore();
            }
        }
    }

    // Public API for HTML buttons
    addGroup() {
        try {
            const input = this.elements.newGroupName;
            const newGroup = this.groupManager.add(input.value);
            input.value = '';
            this.elements.groupSelect.value = newGroup.id;
            this.segmentManager.setSelectedGroup(newGroup.id);
        } catch (error) {
            alert(error.message);
        }
    }

    addSegment = () => {
        try {
            this.segmentManager.add(this.videoSync.getCurrentTimeMs());
        } catch (error) {
            alert(error.message);
        }
    }

    duplicateSelected = () => {
        try {
            this.segmentManager.duplicateSelected();
        } catch (error) {
            alert(error.message);
        }
    }

    splitSelected = () => {
        try {
            this.segmentManager.splitItem();
        } catch (error) {
          throw new Error(error)
        }
    }

    deleteSelected = () => {
        try {
            this.segmentManager.deleteSelected();
        } catch (error) {
            alert(error.message);
        }
    }

    fillGap() {
        try {
            this.segmentManager.fillGap();
        } catch (error) {
            alert(error.message);
        }
    }

    setTcIn() {
        this.quickCreate.setTcIn();
    }

    setTcOut() {
        this.quickCreate.setTcOut();
    }

    saveData() {
        this.persistence.save();
        alert("Données sauvegardées!");
    }

    loadData() {
        try {
            const timestamp = this.persistence.load();
            if (timestamp) {
                alert(`Données chargées (sauvegarde du ${timestamp.toLocaleString()})`);
            } else {
                throw new BusinessError(ErrorCode.PERSISTENCE_NO_SAVE_FOUND);
            }
        } catch (error) {
            alert(error.message);
        }
    }

    exportData() {
        this.persistence.exportToJson();
    }

    clearData() {
        if (confirm("Voulez-vous vraiment effacer tous les segments?")) {
            this.persistence.clear();
        }
    }

    updateSegment() {
        this.uiController.updateSelectedSegment();
    }

    zoomIn() {
        this.timeline.zoomIn(0.5);
    }

    zoomOut() {
        this.timeline.zoomOut(0.5);
    }

    fitTimeline() {
        this.timeline.fit();
    }
}
