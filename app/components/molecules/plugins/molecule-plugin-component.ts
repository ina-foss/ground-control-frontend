
import type { DisplayZone } from "~/api/generate"
import AtomVerifyToggle from "~/components/atoms/verifyToggle/AtomVerifyToggle.vue";
import {cleanText} from "~/utils/span";
import {Status} from "~/api/generate";

export default defineComponent({
  name:"MoleculePluginComponent",
  components: {AtomVerifyToggle},
  emits: ['update:errorMessage', 'update:label'],
  props:{
    zone:{
      type: String as PropType<DisplayZone>,
      required: false
    },
    plugins: {
      type: Object as PropType<Array<PluginWithIdDto>>,
      default : [] ,
      required: false
    },
    label: {
      type: String,
      default: undefined,
    },
    errorMessage: {
      type: [Object, Boolean] as PropType<Record<string,boolean>> ,
      required: true,
    },
    textSpan:{
      type: String,
    },
    pendingVerifiedStatus:{
      type: String as PropType<Status.PENDING | Status.VERIFIED>
    },
    currentSpan:{

    },
    isAnnotationEditable: { type: Boolean, default: true }
  },
  setup(props,{emit,expose}) {
    const { t } = useI18n()
    const { selectComponent } = usePluginStore()
    const {readPluginValues,pluginValues,isForResearch,mainPluginIndex} = useSpanService()
    const {getPluginList} = storeToRefs(usePluginStore())
    const labelTitle = ref()
    const {textSpan,pendingVerifiedStatus,currentSpan,isAnnotationEditable} = props
    const {zone,plugins} = toRefs(props)
    /**
     *@brief List of plugins visually displayed on the component
     * If `plugins` props is not empty, those values will be displayed;
     * otherwise, the `zone` props will be used to filter among all the plugins of the current step
      **/
    const pluginListRead = computed(()=>{
      const visibleList : Array<PluginWithIdDto>  =  plugins.value?.length ? plugins.value : tidiedPluginList.value[zone.value]
      return visibleList?.sort((a,b)=> {
        if( a?.display_config?.order == null && b?.display_config?.order == null ) return 0
        if(a?.display_config?.order == null) return 1
        if(b?.display_config?.order == null) return -1
        return a?.display_config?.order - b?.display_config?.order

      })
    })

    const showErrorMessage = computed(({
      get: () => props.errorMessage,
      set: (value) => emit('update:errorMessage',value) ,
    }))

    const defaultLabel = computed({
      get: () => props.label,
      set: (value) => emit('update:label', value),
    })

    let filteredPlugins=[]
    const pluginSelected=ref('');

    const tidiedPluginList = computed(()=>{
      const listPlugin= getPluginList.value
      const childIds = new Set(
          listPlugin.flatMap(plugin => plugin.children?.map(child => child.id) ?? [])
      );
       filteredPlugins = listPlugin.filter(plugin => !childIds.has(plugin.id));
      return Object.groupBy( filteredPlugins,({display_zone})=>display_zone)
    })


    const extIdMap = computed(()=>{
      const newVal = pluginValues
      const firstObj = Array.isArray(newVal) ? newVal[0] ?? {} : newVal ?? {};
      const result = Object.entries(firstObj).reduce<Record<string, string>>((acc, [dataProperty, value]) => {
        const val = Array.isArray(value) ? value[0] : value;
        acc[dataProperty] = "";
        if (val && typeof val === "object" && "ext_id" in val) {
          acc[dataProperty] = val.ext_id;
        }
        return acc;
      }, {})
      return result
    })



    function checkPluginValues(checkPluginOption?){
     const result =  tidiedPluginList.value[zone.value]?.reduce((acc,plugin) => {
        const pluginCheck = ( !plugin.display_config?.required_value && !plugin.display_config?.main_plugin) && !checkPluginOption?.check_all || (Boolean(pluginValues[readPluginValues(plugin)]?.length) && pluginValues[readPluginValues(plugin)][0] )
        acc[plugin.name] = pluginCheck // store check value for main plugins
        plugin.children?.filter(child=>plugin.available_plugins?.[pluginValues[readPluginValues(plugin)]?.[0]?.ext_id] == child.name).forEach((child)=>{
         const childCheck = !child.display_config?.required_value ||  Boolean(pluginValues[readPluginValues(child)]?.length)
         acc[child.name] = childCheck // store check value for current child plugin
        })
        return acc
      },{})
      return result ?? {}
    }

    function pushSyncTargetIfNeeded(usedPlugin, childrenPlugin, resultForProperty) {
      const syncTargetName = childrenPlugin.display_config?.search_sync_target
      if (!syncTargetName) return

      const syncTargetPlugin = usedPlugin.children?.find(c => c.name === syncTargetName)
      const alreadyPresent = resultForProperty.some(c => c.name === syncTargetName)

      if (syncTargetPlugin && !alreadyPresent) {
        resultForProperty.push(syncTargetPlugin)
      }
    }

    function resolveChildForProperty(usedPlugin, extId, result, dataProperty) {
      const pName = (usedPlugin.available_plugins as Record<string, any>)[extId]
      if (!pName) {
        pluginSelected.value = ""
        return
      }

      const childrenPlugin = getPluginList.value?.find(plugin => plugin.name === pName)
      if (!childrenPlugin) {
        pluginSelected.value = pName
        return
      }

      if (!result[dataProperty]) {
        result[dataProperty] = []
        pluginSelected.value = ""
      }
      result[dataProperty].push(childrenPlugin)

      pushSyncTargetIfNeeded(usedPlugin, childrenPlugin, result[dataProperty])
    }

    const childPluginMap = computed(() => {
      const result = {}

      Object.entries(extIdMap.value).forEach(([dataProperty, extId]) => {
        const usedPlugin = getPluginList.value?.find(
          plugin => readPluginValues(plugin) === dataProperty
        )

        const hasChildren = usedPlugin?.available_plugins && usedPlugin.children?.length !== 0
        if (!hasChildren) return

        resolveChildForProperty(usedPlugin, extId, result, dataProperty)
      })

      return result
    })

    function PickErrorByPlugin(pluginName,target){
      const result = Object.entries(showErrorMessage.value).find(([name,value] )=> name == pluginName && target? value :  !value)
      return result
    }

    /**
     * Refresh the error map with the new state of {pluginName}.
     * The check of the other plugins is recomputed so each label keeps its own error state,
     * and the whole error is cleared as soon as every plugin is valid.
     */
    function refreshErrorState(pluginName: string, isValid: boolean){
      const errors = { ...checkPluginValues(), [pluginName]: isValid }
      showErrorMessage.value = Object.values(errors).every(Boolean) ? false : errors
    }

    function pluginChangeValue(plugin: PluginWithIdDto,event){
      const isEmptyValue = !event?.length || event[0] == null
      const isRequired = Boolean(plugin.display_config?.main_plugin || plugin.display_config?.required_value)
      // A required value that has just been removed must show the error right away,
      // without waiting for the user to click on the confirmation button
      if( isRequired ) refreshErrorState(plugin.name, !isEmptyValue)
      else if( !isEmptyValue && PickErrorByPlugin(plugin.name, false) ) refreshErrorState(plugin.name, true)
    }


    const verifyStatus = ref<Record<string, 'pending' | 'verified'>>({})

    watch(
        pluginValues,
        (newValues) => {
          //parent
          tidiedPluginList.value[zone]?.forEach((plugin) => {
            const key = readPluginValues(plugin)
            if (plugin.display_config?.is_verifiable) {
              verifyStatus.value[key] = newValues[key]?.length && newValues[key][0] != null
                  ? Status.VERIFIED
                  : Status.PENDING
            }
            //child
            plugin.children?.forEach((child) => {
              if (child.display_config?.is_verifiable) {
                const childKey = readPluginValues(child)
                verifyStatus.value[childKey] = newValues[childKey]?.length && newValues[childKey][0] != null
                    ? Status.VERIFIED
                    : Status.PENDING
              }
            })
          })
        },
        { deep: true }
    )

    watch(
      extIdMap,
      (newMap, oldMap) => {
        tidiedPluginList.value[zone]?.forEach(topPlugin => {
          if (!topPlugin.available_plugins) return

          const key = readPluginValues(topPlugin)
          if (!oldMap || newMap[key] === oldMap[key]) return

          // le type change : on reinitialise les children
          topPlugin.children?.forEach(child => {
            const childKey = readPluginValues(child)
            if (pluginValues[childKey]?.length) {
              pluginValues[childKey] = []
            }
          })
        })
      },
      { deep: true }
    )

    const showLabelInput = computed(() => {
      if (isForResearch.value) return true
      if (!mainPluginIndex.value) return true
      const selected = pluginValues[mainPluginIndex.value]?.[0]
      if (!selected || selected.editable === "" || selected.editable ===null) return false

      return true
    })

    watch(
      () => pluginValues[mainPluginIndex.value]?.[0],
      (selected) => {
        if (!selected || selected.editable === "") return

        labelTitle.value = selected.editable
        if (currentSpan?.label && currentSpan?.label !== "") {
          defaultLabel.value = currentSpan.label
        } else {
          defaultLabel.value = selected.copyable === 'false' ? "" : cleanText(textSpan)
        }
      },
      { immediate: true, deep: true }
    )

    const componentRefs = ref<Record<string, any>>({})
    function setComponentRef(name: string, el: any) {
      if (el) componentRefs.value[name] = el
    }

    const lastSyncedExtId = ref<Record<string, string>>({})

    watch(
      pluginValues,
      (newValues) => {
        filteredPlugins.forEach(topPlugin => {
          topPlugin.children?.forEach(child => {
            const target = child.display_config?.search_sync_target
            if (!target) return

            const key = readPluginValues(child)
            const currentValue = newValues[key]?.[0]
            const currentExtId = currentValue?.ext_id

            if (currentExtId && currentExtId !== lastSyncedExtId.value[key]) {
              lastSyncedExtId.value[key] = currentExtId
              componentRefs.value[target]?.setSearchValue(currentExtId)
            }

            // reset si la valeur est vide, pour permettre une nouvelle selection identique plus tard
            if (!currentExtId) {
              lastSyncedExtId.value[key] = ''
            }
          })
        })
      },
      { deep: true }
    )

    expose({
      pluginSelected,
      checkPluginValues,
      verifyStatus
    })

    return{
      pluginListRead,
      pluginChangeValue,
      tidiedPluginList,
      childPluginMap,
      extIdMap,
      showErrorMessage,
      selectComponent,
      readPluginValues,
      pluginValues,
      pluginSelected,
      textSpan,
      defaultLabel,
      t,
      verifyStatus,
      pendingVerifiedStatus,
      isForResearch,
      showLabelInput,
      labelTitle,
      isAnnotationEditable,
      setComponentRef
    }
  }
})

