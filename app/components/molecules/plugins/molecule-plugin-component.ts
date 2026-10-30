
import type {DisplayZone, PluginWithIdDto} from "~/api/generate"
import AtomVerifyToggle from "~/components/atoms/verifyToggle/AtomVerifyToggle.vue";
import {cleanText, isPluginValueRequired} from "~/utils/span";
import { Status, SpanMode } from "~/api/generate";
type PluginItem = { ext_id: string }

const compareByOptionOrder =
    (optionOrder: PluginItem[]) => (typeA: PluginItem, typeB: PluginItem) => {
        const indexA = optionOrder.findIndex(option => option.ext_id === typeA.ext_id)
        const indexB = optionOrder.findIndex(option => option.ext_id === typeB.ext_id)
        if (indexA === -1) return 1
        if (indexB === -1) return -1
        return indexA - indexB
    }

const findChildByName =(
    children: PluginWithIdDto[],
    name: string | undefined
): PluginWithIdDto | undefined => children.find(child => child.name === name)

export default defineComponent({
  name:"MoleculePluginComponent",
  components: {AtomVerifyToggle},
  emits: ['update:errorMessage', 'update:label'],
  props:{
    plugins: {
      type: Object as PropType<Array<PluginWithIdDto>>,
      default : [] ,
      required: false
    },
    zones:{
      type: Array as PropType<DisplayZone[]>,
      required: true,
      default: () => [],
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
    const { readPluginValues, pluginValues,isForResearch, mainPluginIndex, createSpanColorPalette } = useSpanService()
    const {getPluginList} = storeToRefs(usePluginStore())
    const labelTitle = ref()
    const {textSpan,pendingVerifiedStatus,currentSpan,isAnnotationEditable} = props
    const {plugins} = toRefs(props)

    const { getStepSettings } = storeToRefs(useRefreshStore())


    const isMulti = computed(
      () => getStepSettings.value?.mode === SpanMode.MULTI
    )

    const typeGroupRefs = ref<Record<string, HTMLElement>>({})

    function setTypeGroupRef(extId: string, el: Element | null) {
      if (el) {
        typeGroupRefs.value[extId] = el as HTMLElement
      } else {
        delete typeGroupRefs.value[extId]
      }
    }

    /**
     *@brief List of plugins visually displayed on the component
     * If `plugins` props is not empty, those values will be displayed;
     * otherwise, the `zone` props will be used to filter among all the plugins of the current step
      **/
    const pluginListRead = computed(()=>{
      const visibleList : Array<PluginWithIdDto>  =  plugins.value?.length ? plugins.value : zonePlugins.value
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


    const tidiedPluginList = computed(()=>{
      const listPlugin= getPluginList.value
      const childIds = new Set(
          listPlugin.flatMap(plugin => plugin.children?.map(child => child.id) ?? [])
      );
       filteredPlugins = listPlugin.filter(plugin => !childIds.has(plugin.id));
      return Object.groupBy( filteredPlugins,({display_zone})=>display_zone)
    })

    // Plugins des zones demandées (une display_zone par plugin => pas de doublon
    // entre zones). Concatène dans l'ordre des zones fournies.
    const zonePlugins = computed(() =>
      (props.zones ?? []).flatMap((z) => tidiedPluginList.value[z] ?? [])
    )


    const extIdMap = computed(() => {
    const newVal = pluginValues
    const firstObj = Array.isArray(newVal) ? newVal[0] ?? {} : newVal ?? {}

    const result = Object.entries(firstObj)
      .reduce<Record<string, string[]>>((acc, [dataProperty, value]) => {
        const values = Array.isArray(value) ? value : [value]

        acc[dataProperty] = values
          .filter(
            value =>
              value &&
              typeof value === "object" &&
              "ext_id" in value
          )
          .map(value => value.ext_id)

        return acc
      }, {})

    return result
  })

  const derivedPluginSelected = computed(() => {

    for (const [dataProperty, extIds] of Object.entries(extIdMap.value)) {
      const usedPlugin = pluginListRead.value?.find(
        plugin => readPluginValues(plugin) === dataProperty
      )

      if (!usedPlugin?.available_plugins) continue

      for (const extId of extIds) {
        const pName = (usedPlugin.available_plugins as Record<string, any>)[extId]
        if (!pName) continue

        const childrenPlugin =
          usedPlugin.children?.find(child => child.name === pName)
          ?? getPluginList.value?.find(plugin => plugin.name === pName)

        if (!childrenPlugin) {
          return pName
        }
      }
    }

  return ''
})


    function checkPluginValues(checkPluginOption?){
      const result = zonePlugins.value.reduce((acc, plugin) => {
        const hasValue = Boolean(
          pluginValues[readPluginValues(plugin)]?.some(value => value != null)
        )

        const pluginCheck =
          (!isPluginValueRequired(plugin) && !checkPluginOption?.check_all) ||
          hasValue

        acc[plugin.name] = pluginCheck

        const activeChildren =
          childPluginMap.value[readPluginValues(plugin)] ?? []

        activeChildren.forEach(child => {
          const childCheck =
            !isPluginValueRequired(child) ||
            Boolean(pluginValues[readPluginValues(child)]?.length)

          acc[child.name] = childCheck
        })

        return acc
      }, {})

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
        return
      }

      const childrenPlugin =
        usedPlugin.children?.find(child => child.name === pName)
        ?? getPluginList.value?.find(plugin => plugin.name === pName)

        if (!childrenPlugin) {
          return
        }

        if (!result[dataProperty]) {
          result[dataProperty] = []
        }
        result[dataProperty].push(childrenPlugin)

        pushSyncTargetIfNeeded(usedPlugin, childrenPlugin, result[dataProperty])
      }

    const childPluginMap = computed(() => {

      const result: Record<string, PluginWithIdDto[]> = {}

      Object.entries(extIdMap.value).forEach(([dataProperty, extIds]) => {
        const usedPlugin = pluginListRead.value?.find(
          plugin => readPluginValues(plugin) === dataProperty
        )

        const hasChildren = usedPlugin?.available_plugins && usedPlugin.children?.length !== 0
        if (!hasChildren) return

        extIds.forEach(extId => {
          resolveChildForProperty(usedPlugin, extId, result, dataProperty)
        })
      })

      return result
    })

    const selectedTypeChildPluginMap = computed(() =>
      Object.fromEntries(
        (pluginListRead.value ?? []).map(parentPlugin => {
          const parentKey = readPluginValues(parentPlugin)
          const optionOrder =
            selectComponent(parentPlugin)?.props?.pluginItemsConfig ?? []

            const selectedTypes = [...(pluginValues[parentKey] ?? [])].sort(
                compareByOptionOrder(optionOrder)
            )

          const activeChildren = childPluginMap.value[parentKey] ?? []

          const availablePlugins = parentPlugin.available_plugins as
            | Record<string, string>
            | null
            | undefined

          const groups = selectedTypes.flatMap(selectedType => {
            const extId = selectedType?.ext_id


            if (extId == null || !availablePlugins) return []

            const childName = availablePlugins[extId]
            const primaryChild = findChildByName(activeChildren, childName)

              const children = primaryChild ? [primaryChild] : []
            const syncTargetName = primaryChild?.display_config?.search_sync_target

            if (syncTargetName && syncTargetName !== primaryChild?.name) {
              const syncTarget = findChildByName(activeChildren, syncTargetName)

                if (syncTarget) {
                children.push(syncTarget)
              }
            }

            return children.length
              ? [{
                  type: selectedType,
                  tagLabel: resolveSpanTypeTag(
                    selectedType.label,
                    selectedType.tag_label
                  ),
                  children
                }]
              : []
          })

          return [parentKey, groups]
        })
      )
    )


    function getSelectedTypeIds(map: typeof selectedTypeChildPluginMap.value): string[] {
      return Object.values(map)
        .flat()
        .map(group => group.type.ext_id)
    }

    let previousSelectedTypeIds = new Set(
      getSelectedTypeIds(selectedTypeChildPluginMap.value)
    )

    watch(
      selectedTypeChildPluginMap,
      async (newMap) => {
        const currentIds = getSelectedTypeIds(newMap)

        const addedId = currentIds.find(
          id => !previousSelectedTypeIds.has(id)
        )

        previousSelectedTypeIds = new Set(currentIds)

        if (!addedId) return

        await nextTick()

        typeGroupRefs.value[addedId]?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest'
        })
      }
    )

    const getMappedChildName = (parentPlugin: PluginWithIdDto, extId: string): string | undefined =>
      (parentPlugin.available_plugins as Record<string, string> | null | undefined)?.[extId]

    /**
     * @brief Names of the children displayed for a type: the child mapped in `available_plugins`
     * and its `search_sync_target`
     */
    function getChildNamesForType(parentPlugin: PluginWithIdDto, extId: string): string[] {
      const childName = getMappedChildName(parentPlugin, extId)
      if (!childName) return []

      const child =
        findChildByName(parentPlugin.children ?? [], childName)
        ?? findChildByName(getPluginList.value ?? [], childName)
      const syncTargetName = child?.display_config?.search_sync_target
      return syncTargetName ? [childName, syncTargetName] : [childName]
    }

    // When a type is deselected (or replaced by another one), reset the values of its children,
    // including its sync target (its value was synced from the removed type's child),
    // but keep the children mapped to the types that are still selected
    watch(
      extIdMap,
      (newMap, oldMap) => {
        if (isMulti.value && props.currentSpan != null) return
        Object.entries(oldMap ?? {}).forEach(([dataProperty, oldExtIds]) => {
          const parentPlugin = pluginListRead.value?.find(
            plugin => readPluginValues(plugin) === dataProperty
          )
          if (!parentPlugin?.available_plugins) return

          const newExtIds = newMap[dataProperty] ?? []
          const removedExtIds = oldExtIds.filter(extId => !newExtIds.includes(extId))
          if (!removedExtIds.length) return

          const stillUsedNames = new Set(
            newExtIds.map(extId => getMappedChildName(parentPlugin, extId))
          )

          removedExtIds
            .flatMap(extId => getChildNamesForType(parentPlugin, extId))
            .filter(childName => !stillUsedNames.has(childName))
            .forEach(childName => {
              const child = findChildByName(parentPlugin.children ?? [], childName)
              if (child) pluginValues[readPluginValues(child)] = []
            })
        })
      }
    )

    function cleanupInactiveChildPluginValues() {
      zonePlugins.value.forEach(parentPlugin => {
        if (!parentPlugin.available_plugins) return

        const parentKey = readPluginValues(parentPlugin)

        const activeChildKeys = new Set(
          (childPluginMap.value[parentKey] ?? []).map(child =>
            readPluginValues(child)
          )
        )
        const allMappedChildKeys = new Set(
          Object.keys(parentPlugin.available_plugins)
            .flatMap(extId => getChildNamesForType(parentPlugin, extId))
            .map(childName =>
              findChildByName(parentPlugin.children ?? [], childName)
              ?? findChildByName(getPluginList.value ?? [], childName)
            )
            .filter(child => child != null)
            .map(child => readPluginValues(child))
        )


        allMappedChildKeys.forEach(childKey => {
          if (!activeChildKeys.has(childKey)) {
            pluginValues[childKey] = []
          }
        })
      })
    }

    function PickErrorByPlugin(pluginName,target){
      const result = Object.entries(showErrorMessage.value).find(([name,value] )=> name == pluginName && target? value :  !value)
      return result
    }

    function refreshErrorState(pluginName: string, isValid: boolean) {
      const errors = { ...checkPluginValues(), [pluginName]: isValid }
      showErrorMessage.value = Object.values(errors).every(Boolean) ? false : errors
    }

    function pluginChangeValue(plugin: PluginWithIdDto, event: unknown) {
      const pluginKey = readPluginValues(plugin)

      const hasValue = Array.isArray(event)
        ? event.some(value => value != null)
        : event != null

      const isRequired = isPluginValueRequired(plugin)

      // A required value that has just been removed must show the error right away,
      // without waiting for the user to click on the confirmation button
      if (isRequired) {
        refreshErrorState(plugin.name, hasValue)
      } else if (hasValue && PickErrorByPlugin(plugin.name, false)) {
        refreshErrorState(plugin.name, true)
      }
    }

    const verifyStatus = ref<Record<string, 'pending' | 'verified'>>({})

    watch(
        pluginValues,
        (newValues) => {
          //parent
          zonePlugins.value.forEach((plugin) => {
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
      pluginSelected: derivedPluginSelected,
      checkPluginValues,
      verifyStatus,
      cleanupInactiveChildPluginValues
    })

    return{
      pluginListRead,
      zonePlugins,
      pluginChangeValue,
      tidiedPluginList,
      childPluginMap,
      selectedTypeChildPluginMap,
      extIdMap,
      showErrorMessage,
      selectComponent,
      readPluginValues,
      createSpanColorPalette,
      pluginValues,
      textSpan,
      defaultLabel,
      t,
      verifyStatus,
      pendingVerifiedStatus,
      isForResearch,
      showLabelInput,
      labelTitle,
      isAnnotationEditable,
      setComponentRef,
      setTypeGroupRef,
      isMulti,
    }
  }
})

