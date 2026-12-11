import type { PluginWithIdDto, PluginAutocompleteValueDto } from "~/api/generate"
import { Plugin, DisplayZone } from "~/api/generate"
import AtomPluginAutocomplete from '~/components/atoms/plugin/pluginAutocomplete/AtomPluginAutocomplete.vue'
import AtomPluginLabel from '~/components/atoms/plugin/pluginLabel/AtomPluginLabel.vue'
import AtomPluginItemslist from "~/components/atoms/plugin/pluginItemsList/AtomPluginItemslist.vue"
import _ from 'lodash'
import { defineStore } from "pinia"
import AtomPluginInputLabel from "~/components/atoms/plugin/pluginInputLabel/AtomPluginInputLabel.vue";
import AtomPluginSuggestionList
  from "~/components/atoms/plugin/pluginSuggestionList/AtomPluginSuggestionList.vue";
import {AtomPluginEntityListInput, AtomPluginMultiSelectOptions} from "#components";
import { useAvailableZonesMap } from "~/helpers/availableZonesPlugin"

export const usePluginStore = defineStore('plugin',{
  state: () =>{
    return {
      /**
       * List of all the plugin loaded
       **/
      pluginList:[] as PluginWithIdDto[],
      /**
       * List of options array for each plugin
       **/
      pluginOptionsList: [] as{data: PluginAutocompleteValueDto[], id :number}[],
    }
  },
  actions: {

    setPluginList(newPluginList: PluginWithIdDto[]){
      this.pluginList = newPluginList
    },

    /**
    * fetch all the plugins associated to the step id and the type of annotation screen
    **/
    async updatePluginList(step_id: number,annotation_type: string){
      const annotationZoneMap = useAvailableZonesMap();  
      const availableZones = annotationZoneMap[annotation_type] ?? [];

      if(!availableZones.length) return
      const response = Plugin.readAllPluginsPluginsStepStepIdDisplayGet({path:{step_id} ,query: {zone: availableZones}})
      const plugins = await response
      this.setPluginList(plugins)
    },

    async initialFetch(){
      const SEARCHABLE_TYPES = ['autocomplete', 'listitems']
      // `pluginList` is a tree (each plugin can have nested `children`), so a shallow
      // filter would miss every searchable plugin that isn't at the root (e.g. an
      // autocomplete nested under a timelinerow) - flatten it first.
      const flattenPlugins = (plugins: PluginWithIdDto[]): PluginWithIdDto[] =>
        plugins.flatMap((p) => [p, ...flattenPlugins(p.children ?? [])])
      const searchablePlugins = flattenPlugins(this.pluginList).filter(p => SEARCHABLE_TYPES.includes(p.type))
      const results = await Promise.allSettled(
        searchablePlugins.map(async (item) => {
          const data = await Plugin.searchPluginsPluginsPluginIdSearchGet({ path: { plugin_id: item.id }, query: { query: '' } })
          return { id: item.id, data }
        })
      )
      this.pluginOptionsList = results
        .filter((r): r is PromiseFulfilledResult<{ id: number; data: any }> => r.status === 'fulfilled')
        .map(r => r.value)
    },

    selectComponent(pluginConfig: PluginWithIdDto) {
      switch (pluginConfig.type) {
        case 'autocomplete':{
          const itemlist = this.pluginOptionsList.find((item) => item.id === pluginConfig.id)?.data ?? []
          return {component: AtomPluginAutocomplete, props : { pluginItemsConfig:itemlist, plugin: pluginConfig } }
        }
        case 'label': {
          const itemlist = this.pluginOptionsList.find((item) => item.id === pluginConfig.id)?.data ?? []
          return {component: AtomPluginLabel, props : { pluginItemsConfig: itemlist, plugin: pluginConfig } }
        }
        case 'listitems':{
          const itemlist = this.pluginOptionsList.find((item) => item.id === pluginConfig.id)?.data ?? []
          return {component: AtomPluginItemslist, props:{pluginItemsConfig: itemlist, plugin: pluginConfig}}
        }
        case 'inputlabel':{
          return {component: AtomPluginInputLabel, props:{plugin: pluginConfig}}
        }
        case 'suggestionlist':{
          return {component: AtomPluginSuggestionList, props:{plugin: pluginConfig}}
        }
        case 'entitylistinput':{
          return {component: AtomPluginEntityListInput, props:{plugin: pluginConfig}}
        }
        case 'multiselectoptions':{
          return {component: AtomPluginMultiSelectOptions, props:{plugin: pluginConfig}}
        }
        default:
          return null
      }
    }

  },
  getters:{
    getPluginList(state): PluginWithIdDto[]{
      return state.pluginList
    },
    getAllPluginOptionList(state): {data:PluginAutocompleteValueDto[], id:number}[] {
      return state.pluginOptionsList
    }
  }
})
