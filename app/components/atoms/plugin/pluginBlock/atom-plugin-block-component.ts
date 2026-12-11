import { defineComponent } from 'vue'
import AtomPluginAutocomplete from '../pluginAutocomplete/AtomPluginAutocomplete.vue'
import AtomPluginLabel from '../pluginLabel/AtomPluginLabel.vue'
import { usePluginStore } from '~/stores/plugins'
import type { PluginAutocompleteValueWithMetadata } from '~/composables/useSpanService'


export default defineComponent({
  name: 'AtomPluginBlock',
  components:{AtomPluginAutocomplete,AtomPluginLabel},
  props: {
    topicIndex: {type: Number},
    isTopicFirstSegment: {type: Boolean},
    source:{type: Boolean},
    pluginValues: {type: Object as ()=> Record<string,PluginAutocompleteValueWithMetadata[]>}
  },
  emits:['update:pluginValues'],
  setup(props,{emit} ){
    const {getPluginList} = storeToRefs(usePluginStore())

    const { selectComponent } = usePluginStore()

    const pluginValuesModel = computed({
        get: ()  => props.pluginValues,
        set : newValue  => emit('update:pluginValues',newValue)
    })

    const config = getPluginList.value.filter(plugin=>plugin.display_zone==DisplayZone.BLOC || plugin.display_zone==DisplayZone.SEGMENTATION_TOPIC)

    return {
      config,
      selectComponent,
      pluginValuesModel
    }
  }
})
