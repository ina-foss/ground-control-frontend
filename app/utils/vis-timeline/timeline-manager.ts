/**
 * Main application: initialization and coordination
 */

import {DataSet} from 'vis-data'
import { h, render } from 'vue'
import AtomTimelineSegment from '~/components/atoms/timeline/AtomTimelineSegment.vue'
import { Timeline, type TimelineEventPropertiesResult, type TimelineOptions } from "vis-timeline/standalone"
import {createTimelineOptions, INITIAL_GROUPS, patchHourlyMajors} from './timeline-config';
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
import {TypePlugin} from "~/api/generate";
import TimelinePlugin from './timeline-plugin';
import _ from 'lodash'
import { toMs } from '~/utils/vis-timeline/video'

export type TimelineParameters = {
  items?: Segment[],
  plugins: TimelinePlugin,
  isAnnotationEditable: boolean,
  shortcuts: Record<string, () => void> | undefined
  options: Partial<TimelineOptions>
}

type TimelineEvent = {
  "ready" : [],
  "select" : [event: {items: number[], event: Event}],
  "click" : [event: TimelineEventPropertiesResult ],
  "transcription-fusion": [event:{tc: string | number}],
  "update:timeline" : [event: TimelineEventPropertiesResult]
  "validate-segment": [segment: Segment]

}

export default class TimelineManager extends EventEmitter<SegmentManagerEvent & TimelineEvent> {

  public elements: VideoElements
  public timeline: Timeline
  public groups: DataSet<GroupSegment,"id">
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
  public plugins: TimelinePlugin

  private segmentContainers = new Map<string, HTMLDivElement>()
  private appContext = useNuxtApp().vueApp._context

  public verifiableMode : boolean = false
  private isAnnotationEditable = false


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
        // before clearing the datasets, otherwise clearing them is reported as a timeline modification
        this.removeAllListeners()
        this.segmentContainers.forEach(container => render(null, container))
        this.segmentContainers.clear()
        this.items?.clear()
        // removing manually added nodes
        this.groups.forEach(g=> {if(g?.content && typeof g?.content != "string" ) render(null,g.content)})
        this.groups?.clear()
        try { this.timeline?.destroy() } catch (e) { console.warn('vis-timeline destroy failed', e) }
  }


    initTimeline( parameters?: TimelineParameters,){
        const mediaDurationMs = this.video.getDuration()
        this.plugins = parameters.plugins
        this.isAnnotationEditable = parameters?.isAnnotationEditable ?? false
        this.initDatasets(mediaDurationMs,parameters?.items);
        this.timeline = this.createTimelineElement(mediaDurationMs,parameters?.options);
        // l'axe n'est construit qu'au premier rendu : on patche ensuite, puis on redessine
        const patchAxis = () => {
          if (this.destroyed || !patchHourlyMajors(this.timeline)) return
          this.timeline.off('changed', patchAxis)
          this.timeline.redraw()
        }
        this.timeline.on('changed', patchAxis)
        this.videoSync = new VideoSync(this.elements.video,this.timeline,this.elements,this.video);
        this.segmentManager = new SegmentManager(this.items,this.timeline,this.videoSync)
        // groups are built before the segment manager exists: compute their verified state now
        this.groups.getIds().forEach(id => this.refreshGroupLabel(id as string))
        this.initShortcuts(parameters?.shortcuts)

        this.forwardAllEvents(this.segmentManager,this)
        this.setupEventListeners()

        this.resizeToolTip = new ResizeTooltip(this.timeline, this.items,this.segmentManager, this.video.dynamicTumbnails )
        this.resizeToolTip.init()
        this.redrawTimeout = setTimeout(()=>{
          this.timeline.redraw() // redraw the timeline after initialization has been completed
        }, 200)
        // datasets and timeline only exist from here, since the player resolves asynchronously
        this.emit('ready')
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

    setupEventListeners(){
        this.items.on('*', (event, properties) => {
          this.emit('update:timeline',properties)
          if (event === 'remove') {
            properties.items.forEach(itemId => {
                const id = String(itemId)
                const container = this.segmentContainers.get(id)

                if (container) {
                render(null, container)
                this.segmentContainers.delete(id)
                }
            })
        }
          this.refreshGroupLabelsOf(properties)
          if (event === 'add' || event === 'remove' || event === 'update') {
             requestAnimationFrame(() => this.timeline.redraw())
            }
        })
        this.timeline.on('changed', () => {
            const groups = this.elements.container?.querySelectorAll(
                '.vis-foreground .vis-group'
            )

            groups?.forEach(group => {
                const segments = [...group.querySelectorAll('.vis-item:has(.gc-segment-number)')]
                .sort((a, b) =>
                    a.getBoundingClientRect().top - b.getBoundingClientRect().top
                )

                segments.forEach((segment, index) => {
                const number = segment.querySelector('.gc-segment-number')
                if (number) number.textContent = `#${index + 1}`
                })
            })
            })
        this.timeline.on('select', (event) => {
            requestAnimationFrame(() => {
            const container = this.elements.container
            if (!container) return

            const labels = [...container.querySelectorAll('.vis-labelset .vis-label')]
            const rows = [...container.querySelectorAll('.vis-foreground .vis-group')]

            const selectedRow = container
                .querySelector('.vis-item.vis-selected')
                ?.closest('.vis-group')

            container
                .querySelectorAll('.vis-label.selected-group, .vis-group.selected-group')
                .forEach(el => el.classList.remove('selected-group'))

            if (!selectedRow) return

            selectedRow.classList.add('selected-group')
            labels[rows.indexOf(selectedRow)]?.classList.add('selected-group')
            })

            this.emit('select', event)
        })
        this.timeline.on('doubleClick', (event) => {
            // only bubble vis-timeline event which all have a 'time' property
            if (event.time) this.emit('doubleClick', event);
        })
        this.videoSync.on('playheadTimeUpdate', (event) => {this.emit('timechanged',event)})
        this.timeline.on('click', event=>this.emit('click',event))
    }

    initDatasets(duration: number,itemsFromAnnotation?: Segment[]) {
        this.groups = new DataSet(this.plugins.configureTimelineGroupFromPlugin(itemsFromAnnotation))
        if(this.plugins.plugins.filter(p=>p.display_config?.is_verifiable).length) this.verifiableMode = true
        let itemsArray: Partial<Segment>[] = itemsFromAnnotation
        // Look if there are plugins which have 0 segments linked to them
        const dataPropList = this.plugins.plugins.map(p=>p.data_property)
        const usedDataPropList = itemsFromAnnotation.map(s=>s.group)
        const pluginsToAdd = this.plugins.plugins.filter(p=>_.difference(dataPropList,usedDataPropList).includes(p.data_property))
        // Runs the function handleEmptyTimeline with the unused plugin that might have been added after first annotation
        itemsArray.push(...this.plugins.handleEmptyTimeline(duration,pluginsToAdd))

        const rawItems = new DataSet(itemsArray)
        this.items = this.plugins.applyPluginRulesToItems(rawItems)
    }

    createTimelineElement(duration: number,options: Partial<TimelineOptions>) {
        // const checkOverlap = (item) => this.segmentManager?.checkOverlap(item) ?? false;
        const timelineOptions = createTimelineOptions(false,duration,options)
        timelineOptions.template = (segment: Segment) =>
        this.plugins.isThisGroupVerifiable(segment.group)
            ? this.renderSegment(segment)
            : (segment.content ?? '')
        if(!this.elements.container) throw new Error('vis-timeline could not be loaded, missing timeline container')
        return  new Timeline(
            this.elements.container,
            this.items,
            this.groups,
            timelineOptions
        );
    }

    private renderSegment = (segment: Segment): HTMLElement => {
        const containerKey = String(segment.id)
        let container = this.segmentContainers.get(containerKey)

        if (!container) {
        container = document.createElement('div')
        this.segmentContainers.set(containerKey, container)
        }

        const vnode = h(AtomTimelineSegment, {
            segment,
            isAnnotationEditable: this.isAnnotationEditable,
            number: this.items.get({
            filter: item => item.group === segment.group,
            order: (a, b) => (toMs(b)?.start ?? 0) - (toMs(a)?.start ?? 0)
            }).findIndex(item => item.id === segment.id) + 1,
            onValidate: (segment: Segment) => {
                this.emit('validate-segment', segment)
            },
            onTimecodeClick: (timecode: number) => {
                this.videoSync.playRange(Math.max(0, timecode - 5000), timecode, true)
            }
        })
        vnode.appContext = this.appContext

        render(vnode, container)

        return container
    }

    initShortcuts(shortcuts?: Record<string,()=>void>){
    if(shortcuts){
        this.keyboard = new KeyboardShortcuts(
            shortcuts
        );
    }
  }

    /**
     * @brief Filter timeline based on verify filter value
     * @description Update the `visible` property of all the groups according to the value of parameter `filterValue`.
     **/
    filterTimelineByVerified(filterValue: 'all'|'verified'|'unverified', groupSummary: Record<string, boolean>){
      if (!this.groups) return
      const isVisible = (id: string | number) => {
        if (filterValue === 'verified') return !!groupSummary[id]
        if (filterValue === 'unverified') return !groupSummary[id]
        return true
      }
      this.groups.update(this.groups.getIds().map(id => ({ id: id as string, visible: isVisible(id) })))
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

    /**
    * @brief Refresh the labels of every group touched by an items DataSet event (add / update / remove).
    * Covers both the previous group (`oldData`, e.g. removed or moved segment) and the current one (`items`).
    **/
    refreshGroupLabelsOf(properties?: { items?: (string | number)[], oldData?: Partial<Segment>[] } | null) {
        // `items.clear()` in destroy() also fires a remove event
        if (this.destroyed || !properties?.items) return
        const groupIds = new Set<string>()
        properties.oldData?.forEach(s => s?.group && groupIds.add(s.group as string))
        this.items.get(properties.items).forEach(s => s?.group && groupIds.add(s.group as string))
        // update all the groups affected by timeline events
        groupIds.forEach(id => this.refreshGroupLabel(id))
    }

    /**
    * @brief Re-render a verifiable group's label.
    * Must be trigger after an update of the group's item
    **/
    refreshGroupLabel(groupId: string) {
        const group = this.groups?.get(groupId) as GroupSegment | null
        if (!group?.is_verifiable) return
        const isVerified = this.segmentManager.getAllSegmentByGroup(groupId)?.some(s => s.is_verified) ?? false
        const verifiedSegment = this.segmentManager
        .getAllSegmentByGroup(groupId)
        ?.find(segment => segment.is_verified)

        const numberElement = verifiedSegment
        ? [...(this.elements.container?.querySelectorAll<HTMLElement>('[data-segment-id]') ?? [])]
            .find(el => el.dataset.segmentId === String(verifiedSegment.id))
        : undefined

        const selectedSegmentNumber = numberElement
        ? Number(numberElement.textContent?.replace('#', '')) || null
        : null
        this.groups.update({
            id: groupId,
            content: this.plugins.renderGroupLabel(
                groupId,
                group.label ?? groupId,
                true,
                isVerified,
                selectedSegmentNumber,
                group.id
            ),
        })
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
