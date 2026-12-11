/**
 * Timeline configuration and initialization
 */
import type { Timeline, TimelineOptions } from 'vis-timeline/standalone';
import { formatTimelineMajorLabel, formatTimelineMinorLabel } from '~/utils/utils';

export const INITIAL_GROUPS = [
    { id: 1, content: "Thematique", style: "color: red" },
    { id: 2, content: "Mediatique", style: "color: #22c55e" },
    { id: 3, content: "Autres", style: "color: blue" },
];

/**
 * @brief Ajoute des labels majeurs représentant les heures quand la scale est à "minutes"
 * pour faciliter la lecture de la timeline.
 * @returns `true` si le patch est en place, `false` si l'axe n'est pas encore rendu.
 **/
export function patchHourlyMajors(timeline: Timeline): boolean {
    const step = (timeline as any).timeAxis?.step;
    if (!step) return false;

    const timeStepPrototype = Object.getPrototypeOf(step);
    if (timeStepPrototype.__hourlyMajors) return true;

    const originalIsMajor = timeStepPrototype.isMajor;
    timeStepPrototype.isMajor = function (this: any) {
        if (this.scale === 'minute') return this.moment(this.current).minutes() === 0;
        return originalIsMajor.call(this);
    };
    timeStepPrototype.__hourlyMajors = true;
    return true;
}

export function createTimelineOptions(checkOverlapFn, duration: number, options: Partial<TimelineOptions>): TimelineOptions {
    return {
        selectable: true,
        height: "100%",
        editable: {
            add: false,
            updateTime: false,
            updateGroup: false,
            remove: false
        },
        groupEditable: true,
        horizontalScroll: true,
        horizontalScrollKey: "shiftKey",
        verticalScroll: true,
        zoomKey: 'ctrlKey',
        moveable: true,
        itemsAlwaysDraggable: { item: true, range: true },
        multiselect: true,
        zoomable: true,
        zoomMin: 1000,
        zoomMax:  duration ? (duration * 1.1 ) : 1000 * 60 * 60,
        showCurrentTime: true,
        showMajorLabels: true,
        showMinorLabels: true,
        stack: false,
        stackSubgroups: false,
        snap: null,
        orientation: 'top',
        // row height = item height (see MoleculeVideoSegmentation) + vertical margins
        margin: { axis: 8, item: { horizontal: 0, vertical: 12 } },
        min: 0,
        max: duration,
        start: 0,
        end: duration,
        format: {
            minorLabels: (date, scale ) => formatTimelineMinorLabel(date.valueOf(), scale) ,
            majorLabels: (date, scale) => formatTimelineMajorLabel(date.valueOf(), scale),
        },
        onAdd: (item, callback) => {
            item.content = "Nouveau segment";
            callback(item);
        },
        // onMove: (item, callback) => {
        //     callback(checkOverlapFn(item) ? null : item);
        // },
        onUpdate: (item, callback) =>{
            callback(item)
        },
        ...options
    };
}
