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

declare interface Segment {
  start: number | Date,
  end: number | Date,
  id: string,
  content? : string
  group: string,
  subgroup: string,
  style: string,
  editable:{
    updateTime: boolean,
    remove: boolean,
    split: boolean
  },
  plugins?: Record<string,PluginAutocompleteValueDto[]>
}

declare interface GroupSegment {
  id: string,
  order: number?,
  content?: string,
  default_value: string,
  style?: string,
  is_verifiable?: boolean,
  subgroupStack: boolean,
  subgroupOrder: string,
  editable?:{
    updateTime: boolean,
    remove: boolean,
    split: boolean
  },
}

declare interface AmaliaSegment {
  tclevel: number,
  tcin: number,
  tcout: number,
  data: {
    id: number,
    group: number,
    content? : string,
    plugins?: Record<string,PluginAutocompleteValueDto[]>
  }
}
