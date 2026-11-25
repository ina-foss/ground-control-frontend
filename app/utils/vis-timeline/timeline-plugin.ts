import { DataSet } from 'vis-data';
import { h, render, type AppContext } from 'vue';
import AtomTimelineGroupContent from '~/components/atoms/timeline/AtomTimelineGroupContent.vue';

/**
 * @brief Display zones included in the timeline plugin.
 *
 *  WARNING: `DisplayZone.SPAN_WORD` is temporary and will be removed from this list in future versions.
 *  Use `DisplayZone.TIMELINE` instead.
 **/
const INCLUDED_DISPLAY_ZONES: DisplayZone[] = [DisplayZone.TIMELINE_GROUP, DisplayZone.TIMELINE_SEGMENT, DisplayZone.SPAN_WORD,]


export default class TimelinePlugin {
  public store: ReturnType<typeof usePluginStore>;
  public plugins: PluginWithIdDto[];
  public groupArray : GroupSegment[] = []
  /** app context of the Nuxt app, so the group labels rendered outside the component tree can resolve plugins (i18n, pinia, global components...) */
  private appContext: AppContext

  public constructor() {
    this.store = usePluginStore();
    // captured here: `useNuxtApp()` is only available during setup, not in the later timeline event callbacks
    this.appContext = useNuxtApp().vueApp._context

    const {t} = useNuxtApp().$i18n

    this.plugins = this.store.getPluginList.filter(
      (plugin) => plugin.type == TypePlugin.TIMELINEROW && INCLUDED_DISPLAY_ZONES.includes(plugin.display_zone)
    );

    if(this.plugins.length == 0){
      useNuxtApp().$handleApiError({title:t('error.videoSegmentation.pluginTimelineError.title'),message:t('error.videoSegmentation.pluginTimelineError.detail') })
      console.warn(t('error.videoSegmentation.pluginTimelineError.console'),Object.values(INCLUDED_DISPLAY_ZONES).join(', '))
    }

  }

  getPlugin = (id?: string) => {
    const foundPlugin =  this.groupArray.find((g) => g.id == id)
    if (foundPlugin) return foundPlugin
    else{
        console.warn(`No plugin was find for the id: ${id}.\n List of ids available: ${this.groupArray.map(g=>g.id)} `)
        console.warn(this.groupArray)
      }
  }

  isThisGroupTimeEditable = (id?: string) => {
    return this.groupArray.find((p) => p.id == id)?.editable
      ?.updateTime;
  }

  isThisGroupBlank = (id?: string)=> {
    return this.groupArray.find((p) => p.id == id)?.default_value == 'blank'
  }

  isThisGroupAdd = (id?: string)=>{
    return this.groupArray.find((g) => g.id == id)?.editable?.add
  }

  isThisGroupRemovable = (id?: string) => {
    return this.groupArray.find((g) => g.id == id)?.editable
      ?.remove;
  }

  isThisGroupAnnotable = (id?: string) => {
    return this.groupArray.find((g) => g.id == id)?.editable
      ?.annotate;
  }

  isThisGroupVerifiable = (id?: string): boolean => {
    if (id) return this.getPluginFromGroupId(id)?.display_config?.is_verifiable ?? false
    return false
  }

  isThisGroupSplittable = (id: string) => {
    return this.groupArray.find((g) => g.id == id)?.editable
      ?.split;
  }

  /**
  * @brief Resolve the plugin a timeline group comes from: the static plugin whose
  * `data_property` is the group id, otherwise the autobind plugin (dynamic groups).
  **/
  getPluginFromGroupId = (id: string) => {
    return this.plugins.find((p) => p.data_property == id)
      ?? this.plugins.find(p => p.display_config?.autobind)
  }

  getPluginsFromGroupId = (id: string) => {
    return this.getPluginFromGroupId(id)?.children
  }

  /**
  * @brief List every plugin that declares a rule triggered by `cause`.
  * Each entry pairs the plugin with the `actions` its matching rules request
  * (e.g. 'split'). Plugins without any matching rule are filtered out.
  **/
  getAllPluginsWithRulesByCause = (cause: string) => {
    return this.plugins
      .map(p => {
        const matching = (p.display_config.rules ?? []).filter(r => r.cause === cause);
        return { plugin: p, actions: matching.map(r => r.action) };
      })
      .filter(entry => entry.actions.length > 0);
  }

  /**
  * @brief Run `callback` for every plugin whose rules react to `cause` with `action`.
  * Wraps the recurring "find targets by cause, keep those requesting this action" loop
  * so call sites only describe what to do with each `target`.
  **/
  forEachRuleTargeted(cause: any, action: string, callback: (target: {plugin:PluginWithIdDto, actions: string[]})=>void){
      this.getAllPluginsWithRulesByCause(cause).forEach((target)=>{
        if(target.actions.includes(action)){
          callback(target)
        }
      })
    }

  createTimelineGroupItem(plugin:PluginWithIdDto): GroupSegment{

    return {
        id: plugin.data_property ?? '' ,
        content: plugin.display_config?.label ?? undefined,
        default_value: plugin.display_config?.default_value ?? undefined,
        editable: plugin.display_config?.editable as EditableSegmentRules ,
        order: plugin.display_config?.order ?? null,
        style: plugin.display_config?.style as string ?? "",
        subgroupStack: plugin.display_config?.stack as boolean ?? false,
        subgroupOrder: plugin.display_config?.stack
          ? 'start'
          : undefined,
    }
  }

  /**
  * @brief Build the vis-timeline group definitions from the plugin list.
  * Groups are ordered by their `display_config.order` (plugins without an order
  * are pushed to the end) and mapped to the group shape the timeline expects.
  **/
  configureTimelineGroupFromPlugin = (initialItems?: Segment[]) => {

    // find all the static plugins
    let staticGroupArray : GroupSegment[] = this.plugins
      .filter(p=> !p.display_config?.autobind)
      .sort((a, b) => {
        if ( a?.display_config?.order == null && b?.display_config?.order == null) return 0;
        if (a?.display_config?.order == null) return 1;
        if (b?.display_config?.order == null) return -1;
        return a?.display_config?.order - b?.display_config?.order;
      })
      .map((plugin) =>{
      return this.createStaticPluginGroup(plugin)
    }
      );
    const dynamicPlugin = this.plugins
      .find(p=> p.display_config?.autobind)
    if(dynamicPlugin){
      const dynamicGroupArray = initialItems
        .filter((segment:Segment)=> !staticGroupArray.map(p=>p.id).includes(segment.group)  )
        .reduce(( acc: GroupSegment[] , segment: Segment  ) => {
          if(!acc.map(p=>p?.id).includes(segment.group)){
            acc.push(this.createDynamicPluginGroup(segment, dynamicPlugin))
        }
            return acc
      },[])

      staticGroupArray = staticGroupArray.concat(dynamicGroupArray)

    }
    this.groupArray = staticGroupArray
    return staticGroupArray
  }

  createStaticPluginGroup = (
    plugin: PluginWithIdDto
  ) => ({
    id: plugin.data_property,
    content: plugin.display_config?.label,
    default_value: plugin.display_config?.default_value,
    editable: this.segmentActionFactory(plugin.display_config?.editable as Partial<SegmentEditElements>),
    itemStyle: plugin.display_config?.style ?? "",
    subgroupStack: plugin.display_config?.stack ?? false,
    subgroupOrder: plugin.display_config?.stack
      ? 'start'
      : undefined,
  })

  createDynamicPluginGroup = (
    segment: Segment,
    dynamicPlugin: PluginWithIdDto
  ) => {
    const label = segment.label ?? String(segment.group)
    const isVerifiable = !!dynamicPlugin.display_config?.is_verifiable
    return {
    id: segment.group,
    label,
    titre_collection_analyse: segment.titre_collection_analyse,
    is_verifiable: isVerifiable,
    // verified state is unknown here (segments aren't loaded yet), refreshed by `TimelineManager.refreshGroupLabel`
    content: this.renderGroupLabel(
      segment.group,
      label,
      isVerifiable,
      false,
      null,
      segment.titre_collection_analyse
    ),
    editable: this.segmentActionFactory(dynamicPlugin.display_config?.editable as Partial<SegmentEditElements>),
    autobind: undefined,
    itemStyle: (dynamicPlugin.display_config?.style ?? ""),
    default_value: dynamicPlugin.display_config?.default_value,
    subgroupStack: dynamicPlugin.display_config?.stack ?? false,
    subgroupOrder: dynamicPlugin.display_config?.orderKey ??
      (dynamicPlugin.display_config?.stack ?
        "start"
        : undefined),
    }
  }

  /**
  * @brief Render a group label (name + verification status) into a DOM element.
  * vis-timeline appends an HTMLElement `content` as-is into the group label (Group.setData).
  * TEMPORARY: hyperscript, to be replaced by a dedicated component.
  **/
  renderGroupLabel = (
    groupId: string,
    label: string,
    isVerifiable: boolean,
    isVerified: boolean,
    selectedSegmentNumber: number | null = null,
    titre_collection_analyse?: string,
    oldEl?: HTMLDivElement
  ) => {
    const labelEl = oldEl ?? document.createElement('div')
    const vnode = h(AtomTimelineGroupContent, {
      label,
      isVerifiable,
      isVerified,
      selectedSegmentNumber,
      titre_collection_analyse
    })
    vnode.appContext = this.appContext

    render(
      vnode,
      labelEl,
    )
    return labelEl
  }

  segmentActionFactory(values?: Partial<SegmentEditElements>): SegmentEditElements {
    return {
      add: true,
      annotate: true,
      updateTime: true,
      split: true,
      remove: false,
      ...values
    }
  }


  /**
  * @brief Resolve a group id into its plugin's `data_property`.
  * A string is assumed to already be a `data_property` and returned as-is;
  * returns `undefined` when no plugin matches the given id.
  **/
  convertIdIntoDataProperty = (id?: number | string | null) => {
    return id
  }

  /**
  * @brief Resolve a `data_property` into its plugin's group id.
  * A number is assumed to already be an id and returned as-is. Warns and returns
  * `undefined` when the `data_property` does not match exactly one plugin.
  **/
  convertDataPropertyIntoId = (data_prop?: string | number | null) => {
    return data_prop
  }

  /**
  * @brief Build the initial items for an empty timeline from the plugins' defaults.
  * By default, runs on all the available plugins, if `plugins` are given, only runs on those.
  * Plugins configured as 'filled' get a single segment spanning `0` to `duration`;
  * Plugins configured as 'blank' stays empty.
  **/
  handleEmptyTimeline = (duration: number, newPlugins? :PluginWithIdDto[]) => {
    const items : Partial<Segment>[] = []

    newPlugins?.forEach((plugin) => {
      if (plugin.display_config?.default_value == 'filled') {
        items.push({
          group: plugin.data_property,
          start: 0,
          end: duration,
        });
      }
      else if (plugin.display_config?.default_value == 'blank'){
        // adds nothing
      }
    })

    return items;
  }

  /**
  * @brief Return the `items` array with the right configuration accorded to its plugin.
  * If at least one element is missing a key parameter (start or end), will throw an error
  **/
  applyPluginRulesToItems = (items:  DataSet<Partial<Segment>,"id">) : DataSet<Segment,"id"> => {
     return new DataSet( items.map((item: Partial<Segment>,id ) => {
      const plugin = this.getPlugin(item.group)
      const { style, ...itemWithoutStyle } = item;

      const itemStyle = style || plugin?.itemStyle || ''

      const backgroundColor = itemStyle.match(
        /(?:^|;)\s*background-color\s*:\s*([^;]+)/i
      )?.[1]?.trim()

      const borderColor = itemStyle.match(
        /(?:^|;)\s*border-color\s*:\s*([^;]+)/i
      )?.[1]?.trim()

      const segmentStyle = backgroundColor && borderColor
        ? `${itemStyle.replace(/(?:^|;)\s*background-color\s*:\s*[^;]+;?/i, ';')};
          background-color: var(--gc-segment-hover-bg, ${backgroundColor});
          --gc-segment-active-bg: ${borderColor};`
        : itemStyle

      const newItem = {
        ...itemWithoutStyle,
        title: item.title || item.content || '',
        style: segmentStyle,
        subgroup: plugin?.subgroupStack ? id : undefined,
        editable: {
          updateTime: item.editable?.updateTime ?? this.isThisGroupTimeEditable(item.group),
          remove: item.editable?.remove ?? this.isThisGroupRemovable(item.group),
          annotate: item.editable?.annotate ?? this.isThisGroupAnnotable(item.group)
        }
      } as Segment
      if (newItem.start == undefined || newItem.end == undefined) throw Error(`Tried to fill the timeline with wrong formatted data.\n start : ${newItem.start}\n end : ${newItem.end} `)
      return newItem
    })
    )
  }
}
