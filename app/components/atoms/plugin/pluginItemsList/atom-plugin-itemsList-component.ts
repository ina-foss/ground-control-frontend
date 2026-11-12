import _ from 'lodash'
import type { PluginWithIdDto, SpanSettings } from '~/api/generate'
import { Plugin, SpanMode } from '~/api/generate'
import { useI18n } from '#imports'
import {inject} from "vue";

export default defineComponent({
  name: 'AtomPluginItemslist',
  props: {
    pluginValue: {
      type: Object,
    },
    plugin: {type :Object as PropType<PluginWithIdDto>, required: true},
    pluginItemsConfig: {},
    groupDisplay: {},
    error:{type: Boolean, required: false}
  },
  emits:['update:pluginValue'],
  setup(props, {emit}) {
    const { isForResearch } = useSpanService()
    const { getStepSettings } = storeToRefs(useRefreshStore())
    const settings = computed<SpanSettings | undefined>(
  () => getStepSettings.value
  )


  const isMulti = computed(
    () => settings.value?.mode === SpanMode.MULTI
  )



    const { t } = useI18n()
    const isAnnotationEditable = inject('isAnnotationEditable')
    const { plugin, pluginItemsConfig : pluginItemsConfig } = toRefs(props)

    const { data } = useAsyncData(`${plugin.value.name}`, async () => await Plugin.searchPluginsPluginsPluginIdSearchGet({ path: { plugin_id: plugin.value?.id }, query: { query: '' } }), { immediate: false })

    const all_entities_plugin =  {
      id: "",
      ext_id: "",
      label: "Chercher",
      description: null,
      image: null,
      categories:null,
    }
    const allOptions = computed(()=> data.value ?? pluginItemsConfig.value.map(plugin=>{
      if( plugin.categories && !Array.isArray(plugin.categories) ){
        plugin.categories = JSON.parse(plugin.categories?.replace(/'/g, '"'))
      }
      return plugin
      }
    ))

    const visibleOptions  = computed(() => {
      return allOptions.value.slice(0, plugin.value?.display_config?.max_items ?? 4)
    })

    const dropdownOptions = computed( () => {
      return  _.difference(allOptions.value, visibleOptions.value)
    })

    const groupButtonLayout = computed(()=>{
      return allOptions.value.some(option=>option.group)
    })

    const isCountVisibile = computed(()=>{
      return plugin.value?.display_config?.count_visibility
    })

    const groupByOptions =  computed(()=>_.groupBy(allOptions.value,"group"))

    const pluginValueModel = computed({
        get: () => {
           if (isMulti.value) {
            return  Array.isArray(props.pluginValue) 
            ? props.pluginValue 
            : props.pluginValue
              ? [props.pluginValue]
              : []
          }

           return Array.isArray(props.pluginValue)
            ? props.pluginValue[0]
            : props.pluginValue
        },

        set : newValue => 
          Array.isArray(newValue) 
            ? emit('update:pluginValue',newValue) 
            : emit('update:pluginValue',[newValue])
    })


  function isOptionSelected(option: any) {
    if (isMulti.value) {
      return Array.isArray(pluginValueModel.value)
        && pluginValueModel.value.some(value => _.isEqual(value, option))
    }

    return _.isEqual(pluginValueModel.value, option)
  }

  function toggleOption(option: any) {
  if (!isAnnotationEditable) return

  if (!isMulti.value) {
    pluginValueModel.value = isOptionSelected(option) ? null : option
    return
  }

  const currentValues = Array.isArray(pluginValueModel.value)
    ? [...pluginValueModel.value]
    : []

  const optionIndex = currentValues.findIndex(value => _.isEqual(value, option))

  if (optionIndex >= 0) {
    currentValues.splice(optionIndex, 1)
  } else {
    currentValues.push(option)
  }

  pluginValueModel.value = currentValues
}

function handleDropdownSelection(option: any) {
  if (!option) {
    if (!isMulti.value) {
      pluginValueModel.value = null
    }
    return
  }

  if (isMulti.value) {
    if (!isOptionSelected(option)) {
      toggleOption(option)
    }
    return
  }

  pluginValueModel.value = option
}



    /**
      Generates a customized label by removing the object's group name from its label.

      The function:
      - Normalizes the group's name to lowercase and removes a trailing "s" (plural form).
      - Checks whether the label contains the group name (case-insensitive).
      - If it does, removes the group name from the label, cleans extra spaces,
        and returns the result with an uppercase first letter.
      - If not, returns the original label unchanged.

      Param :
        object: An object containing at least a `group` and a `label` property.
      Returns :
        A cleaned and formatted label string.
     */

    function customizedLabel(object:any) {
      if(isForResearch.value) {
        const group = object.group.toLowerCase().replace(/s$/, "");
        if (object.label.toLowerCase().includes(group)) {
          const newLabel = object.label.replace(new RegExp(group, "i"), "").replace(/\s+/g, " ").trim();
          return capitalize(newLabel);
        }
      }
      return object.label
    }

    return {
      isEqual: _.isEqual,
      pluginValueModel,
      allOptions,
      visibleOptions,
      dropdownOptions,
      all_entities_plugin,
      groupButtonLayout,
      groupByOptions,
      customizedLabel,
      t,
      isAnnotationEditable,
      isCountVisibile,
      isMulti,
      isOptionSelected,
      toggleOption,
      handleDropdownSelection,
    }
  },
})
