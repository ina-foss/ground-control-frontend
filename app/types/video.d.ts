declare interface VideoElements {
    video: HTMLElement | null;
    container: HTMLElement | null;
    currentTime:HTMLElement | null;
    duration: HTMLElement | null;
    btnTcIn: HTMLElement | null;
    btnTcOut: HTMLElement | null;
    status: HTMLElement | null;
    groupSelect: HTMLElement | null;
    newGroupName: HTMLElement | null;
    segmentInfo: HTMLElement | null;
    segmentEdit: HTMLElement | null;
    editTitle: HTMLElement | null;
    editStart: HTMLElement | null;
    editEnd: HTMLElement | null;
}

declare interface SegmentEditElements {
  add: boolean,
  annotate: boolean
  updateTime: boolean,
  remove: boolean,
  split: boolean
}

declare interface Segment {
  start: number | Date,
  end: number | Date,
  id: string,
  content? : string
  titre_collection_analyse?: string
  title?: string
  group: string,
  subgroup: string,
  style: string,
  editable:SegmentEditElements,
  plugins?: Record<string,PluginAutocompleteValueDto[]>
  /** the segment chosen for its verifiable group */
  is_verified?: boolean
}


declare interface GroupSegment {
  id: string,
  order: number?,
  content?: string | HTMLElement,
  /** raw group name, `content` may be a rendered element */
  label?: string,
  titre_collection_analyse?: string
  default_value?: string,
  style?: string,
  /** CSS applied to the group's segments (plugin `display_config.style`) */
  itemStyle?: string,
  /** vis-timeline: hide the row when false */
  visible?: boolean,
  is_verifiable?: boolean,
  subgroupStack: boolean,
  subgroupOrder?: string,
  editable?: SegmetnEditElements,
}

declare interface AmaliaSegment {
  tclevel: number,
  tcin: number,
  tcout: number,
  data: {
    id: number,
    group: number,
    content? : string,
    label?: string
    plugins?: Record<string,PluginAutocompleteValueDto[]>
  }
}
