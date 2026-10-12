import _ from 'lodash'
import { TypePlugin, type PluginAutocompleteValueDTO, type PluginWithIdDto, SpanAction, type SpanSettings } from '~/api/generate'
import { useOptions } from '~/stores/annotation-options'
import { usePluginStore } from "~/stores/plugins";
import { computeColorByLabel, useI18n } from '#imports'
import { getColorWithOpacity } from "~/utils/color";
import type { Span, SpanGroup } from '~/types/span'

export type PluginAutocompleteValueWithMetadata = PluginAutocompleteValueDTO & {
  metadata?: Record<string, any> | null;
};

let spanServiceInstance: ReturnType<typeof createSpanService> | null = null

function createSpanService() {

  // ----- Imports ------
  const nuxtApp = useNuxtApp()
  const { t } = useI18n()
  const { $application } = useService()
  const { extractTextFromSpan } = $application

  // ----- Plugin Store ------
  const { options } = useOptions()
  const pluginStore = usePluginStore()
  const { pluginList } = storeToRefs(pluginStore)

  // ----- Types ------
  type pluginValues = Record<string, PluginAutocompleteValueDTO[]>

  interface State {
    selection: Selection | null,
    range: Range | null
  }

  // ----- Refs ------
  const spanClicked = ref(false)
  const spanArray = useState<Array<AnySpan | null>>('spanArray', () => [{ id: 0, label: "", plugins: [] }])
  const spanMenu = ref()
  const tagOverlayPanel = ref()
  const spanControlPanelMenu = ref()
  const spanControlPanelMenuSegment = ref()
  const op = ref()
  const createdPluginOptionsList = ref([])
  const linkMode = ref(false)
  const newFocus = ref<number | undefined>()
  const spanMenuSelected = ref<number | undefined>(undefined)
  const spanRole = ref<number | undefined>(undefined)
  const mainGroupPluginIndexVirtual = ref<number | undefined>(undefined)
  const selectedGroupVirtual = ref<any | undefined>(undefined)
  const labelSelected = ref([])
  const deletedNum = ref<number>()
  const spanForm = ref()
  const segmentForm = ref()
  const spansChanged = ref(false)
  const { getStepSettings } = storeToRefs(useRefreshStore())
  const settings = computed<SpanSettings | undefined>(() => getStepSettings.value)
  const isSpanManagementMenuOpen = ref(false)

  // Tags appended to the DOM but not positioned yet, see `scheduleOverlapPass`
  const pendingTags = new Set<HTMLDivElement>()
  let overlapPassScheduled = false

  // Word wrappers and their timecode bounds, valid only during `appendAllSpansToDOM`
  let wordWrapperIndex: { wrapper: HTMLElement, firstTc: number, lastTc: number }[] | null = null

  const menuSpan = () => spanArray.value[spanMenuSelected.value]
  const groupPayload = (suppression = false) => ({
    span: menuSpan(),
    role: spanRole,
    selectedGroup: selectedGroupVirtual.value,
    mainGroupPluginIndex: mainGroupPluginIndexVirtual.value,
    ...(suppression ? { suppression: true } : {}),
  })

  function buildContextMenuOptions(type?: string, editable = true, controlPanel = false) {
    const form = type === 'segment' ? segmentForm : spanForm
    if (!editable) {
      return [{
        label: t('contextMenu.showProperties'),
        command: () => form.value?.open(type === 'segment' ? groupPayload() : { span: menuSpan() }),
      }]
    }
    if (type === 'segment' || controlPanel) {
      return [
        { label: t('contextMenu.editProperties'), command: () => form.value?.open(groupPayload()) },
        { id: 2, label: t('contextMenu.delete'), command: () => form.value?.open(groupPayload(true)) },
      ]
    }
    return [
      { label: t('contextMenu.editProperties'), command: () => spanForm.value?.open({ span: menuSpan() }), permission: SpanAction.EDIT_PROPERTIES },
      { id: 1, label: t('contextMenu.editBounds'), command: (event) => showDragPin(event), permission: SpanAction.EDIT_EDGES },
      { id: 2, label: t('contextMenu.delete'), command: () => spanForm.value?.open({ span: menuSpan(), suppression: true }), permission: SpanAction.REMOVE },
    ]
  }

  const contextMenuOptions = computed(() => buildContextMenuOptions())
  const contextMenuOptionsSegment = computed(() => buildContextMenuOptions('segment'))
  const contextMenuReadOptions = computed(() => buildContextMenuOptions(undefined, false))
  const contextControlPanelMenuOptions = computed(() => buildContextMenuOptions(undefined, true, true))

  function getContextMenuAvailableOptions(isAnnotationEditable: boolean = true, controlPanel: boolean = false){
    return buildContextMenuOptions(menuSpan()?.type, isAnnotationEditable, controlPanel)
      .filter((option) => {
        const permission = (option as { permission?: SpanAction }).permission
        return !permission || settings.value?.actions?.includes(permission)
      })
  }
  const tagContextMenuEvent = ref<MouseEvent | null>(null)
  const tagContextMenuSpan = ref<any>(null)
  const contextMenuModel = ref([])
  const pluginValues = reactive<pluginValues>({})
  const state: State = reactive({
    selection: null,
    range: null
  })


  // ------ Computed -------
  const pluginOptionsList = computed(() => pluginStore.pluginOptionsList)

  const mainPluginId = computed(() => {
    return pluginList?.value?.find(plugin => plugin.display_config?.main_plugin == true)?.id || undefined
  })

  const mainPlugin = computed(() => {
    return pluginList?.value?.find(plugin => plugin.display_config?.main_plugin == true) || undefined
  })

  const mainGroupPluginId = computed(() => {
    return pluginList.value?.find(plugin => plugin.display_zone == 'group_modal')?.id || undefined
  })

  const mainPluginIndex = computed(() => {
    if (mainPluginId.value) {
      const mainPlugin = pluginList.value.find(plugin => plugin.id == mainPluginId.value)
      return readPluginValues(mainPlugin)
    }
    return undefined
  })

  const mainGroupPluginIndex = computed(() => {
    if (mainPluginId.value) {
      const mainGroupPlugin = pluginList.value.find(plugin => plugin.id == mainGroupPluginId.value)
      return readPluginValues(mainGroupPlugin)
    }
    return undefined
  })

  const mainPluginValueOccurence = computed(() => {
    const primaryOccurrences = spanArray.value
      .map(span => {
        if (isSpan(span) || isVirtualSpan(span)) {
          return span?.plugins[mainPluginIndex.value]?.[0]
        }
      })
      .reduce((acc: PluginAutocompleteValueDTO[], value: PluginAutocompleteValueDTO) => {
        if (!acc.includes(value) && value) acc.push(value)
        return acc
      }, []) as PluginAutocompleteValueDTO[]

    const secondaryOccurrences = spanArray.value
      .flatMap(span => {
        if (isSpan(span) || isVirtualSpan(span)) {
          return span?.plugins[mainPluginIndex.value]?.slice(1) ?? []
        }

        return []
      })
      .reduce((acc: PluginAutocompleteValueDTO[], value: PluginAutocompleteValueDTO) => {
        const alreadyExists = [...primaryOccurrences, ...acc].some(existingValue =>
          _.isEqual(existingValue, value)
        )

        if (!alreadyExists) {
          acc.push(value)
        }

        return acc
      }, [])

    return [
      ...primaryOccurrences,
      ...secondaryOccurrences
    ]
  })

  const mainGroupPluginValueOccurence = computed(() => {
    return spanArray.value.map(span => {
      if (isSpanGroup(span)) return span?.plugins[mainGroupPluginIndex.value]?.[0]
    })
      .reduce((acc: PluginAutocompleteValueDTO[], value: PluginAutocompleteValueDTO) => {
        if (!acc.includes(value) && value) acc.push(value)
        return acc
      }, []) as PluginAutocompleteValueDTO[]
  })

  const spanCount = computed<number>(() => spanArray.value.length)

  const dragData = reactive<{ pin_position: string | undefined, spanid: number | undefined }>({
    pin_position: undefined,
    spanid: undefined,
  })

  const isForResearch = computed(() => {
    return !!(pluginList?.value?.find(plugin => plugin.display_zone === "group_modal")?.id)
  })

  // ----- Functions -----
  function focusGroup({ groupId }: { groupId: number }) {
    newFocus.value = groupId
  }

  function initPluginValues(iterator?: Array<PluginWithIdDto>) {
    if (!Array.isArray(iterator)) return

    iterator.forEach(plugin => {
      if (plugin.data_property) pluginValues[plugin.data_property] = [] // Creation des variables utilisee en tant qu'input
      else pluginValues[`plugin-${plugin.id}`] = [] // Creation des variables utilisee en tant qu'input
    })
  }

  function readPluginValues(plugin: PluginWithIdDto) {
    return plugin.data_property ? plugin.data_property : `plugin-${plugin.id}`
  }


  function affectPluginValues(values?: pluginValues) {
    if (values) {
      Object.assign(pluginValues, values)
    }
  }


  function addPluginItems(groupedByPlugin: any, pluginKey: string, pluginArray: any) {
    if (!groupedByPlugin[pluginKey]) {
      groupedByPlugin[pluginKey] = []
    }
    if (!Array.isArray(pluginArray) || pluginArray.length === 0) return

    pluginArray.forEach(pluginItem => {
      // Cherche si ce plugin existe déjà
      const existing = groupedByPlugin[pluginKey].find(
        entry => entry[0]?.id === pluginItem.id
      )

      if (existing) {
        // Incrémente le compteur existant
        existing[1].count++
      } else {
        // Crée une nouvelle entrée
        groupedByPlugin[pluginKey].push([pluginItem, { count: 1 }])
      }
    })
  }

  function countByPlugin(data: any) {
    const groupedByPlugin = {}
    data.value.forEach(item => {
      if (item == undefined || item.plugins?.length == 0) return
      const plugins = item.plugins
      if (!plugins) return

      Object.keys(plugins).forEach(pluginKey =>
        addPluginItems(groupedByPlugin, pluginKey, plugins[pluginKey]))
    })
    return groupedByPlugin
  }

  function decrementPluginCount(span: Span) {
    if (span.plugins === undefined) return
    const countedData = countByPlugin(spanArray)
    const currentPlugin = span?.plugins[mainPluginIndex.value]?.[0]
    if (!currentPlugin) return

    // Trouver la clé du plugin dans countedData qui contient ce plugin
    const pluginKey = Object.keys(countedData).find(key =>
      countedData[key].some(entry => entry[0].id === currentPlugin.id)
    )
    if (!pluginKey) return

    // Récupèrer l'entrée correspondante dans countedData
    const entryInCountedData = countedData[pluginKey].find(
      entry => entry[0].id === currentPlugin.id
    )

    // Trouver l'index dans pluginOptionsListTest
    const existingIndex = createdPluginOptionsList.value.findIndex(
      p => p.id === currentPlugin.id
    )
    if (existingIndex === -1) return

    if (entryInCountedData[1].count === 1) {
      createdPluginOptionsList.value.splice(existingIndex, 1)
    }
    entryInCountedData[1].count--
  }

  function removeSpanFromDOM(span: Span) {
    decrementPluginCount(span)

    const tag = document.querySelector(`tag[spanid="${span.id}"]`)
    if (tag) tag.remove()
    if (span.nodes) {
      span.nodes.forEach((node: HTMLDivElement) => {
        node.style.backgroundColor = null
        node.querySelectorAll('border').forEach(border => border.remove())
        node.querySelectorAll(`bg${span.id}`).forEach(border => border.remove())
        node.querySelectorAll('pinWrapper').forEach(pin => pin.remove())
      })
    }
  }

  const recordSpanId = (event: DragEvent, direction: string) => {
    // Pour l'evenement drop
    event.dataTransfer?.setData('pin_position', direction)
    event.dataTransfer.setData('spanid', markRaw(spanMenuSelected.value) ?? markRaw(newFocus.value))

    // Pour l'evenement dragover et dragleave
    dragData.spanid = markRaw(spanMenuSelected.value) ?? markRaw(newFocus.value)
    dragData.pin_position = direction
  }

  /**
   * Callback invoked after user stop dragging a span border
   *
   **/
  const dropPin = () => {
    const nodesToAdd = [...document.querySelectorAll('div .dragged_outer ')]
    const nodesToRemove = [...document.querySelectorAll('div .dragged_inner ')]
    nodesToAdd.forEach(node => node.classList.remove('dragged_outer'))
    nodesToRemove.forEach(node => node.classList.remove('dragged_inner'))
    const spanId = event.dataTransfer.getData('spanid')
    const span: Span = spanArray.value[spanId] as Span

    // Case where user try to delete the entire span
    if (_.isEqual(nodesToRemove, span.nodes)) {
      nuxtApp.$handleApiError({ message: t('span.editBorders.errors.removeAllNodesError'), title: t('span.editBorders.errors.errorTitle') })
      hideDragPin(span)
      return
    }

    if (nodesToRemove.length == 0 && nodesToAdd.length == 0) {
      nuxtApp.$handleApiError({ message: t('span.editBorders.errors.wrongDirectionError'), title: t('span.editBorders.errors.errorTitle') })
      hideDragPin(span)
      return
    }

    if (!span?.deletedItems) {
      removeSpanFromDOM(span)
      if (nodesToRemove.length > 0) span.nodes = _.difference(span.nodes, nodesToRemove)
      else if (event.dataTransfer.getData('pin_position') == 'left') {
        span.nodes = nodesToAdd.concat(span.nodes)
      } else {
        span.nodes = span.nodes.concat(nodesToAdd)
      }
      span.tcin = span.nodes[0].getAttribute('tcin')
      span.tcout = span.nodes[span.nodes.length - 1].getAttribute('tcout')
      deletedNum.value = span.deletedItems
      applySpan(span)
      newFocus.value = null
    }

  }


  const handleDrop = (event: DragEvent) => {
    event.preventDefault()
    if (event.dataTransfer.getData('pin_position')) dropPin()
  }

  function deleteSpan(span: AnySpan) {
    if (isSpan(span)) removeSpanFromDOM(span)
    spanArray.value.filter(el => el && isSpanGroup(el)).forEach(spanArrayElement => {
      // Retire les assignations de role du span que l'on supprime
      _.remove(spanArrayElement.spans, span => span.spanId == spanMenuSelected.value)
    })

    spanArray.value[spanMenuSelected.value] = undefined


  }

  function createSpanColorPalette(pluginId: number | undefined, pluginValue: any, opacity: number = 0.25): string | undefined {
    const plugin = pluginList.value.find(plugin => plugin.id === pluginId)
    if (plugin) {
      const options = pluginOptionsList.value.find(
        entry => entry.id === plugin.id
      )

      if (!options) {
        return getColorWithOpacity(opacity)
      }

      if (options.data.length <= DEFAULT_COLOR_CYLCLING.length) { // absolute color based only on plugin

        return getAbsolutePluginColor(pluginValue, options, plugin, opacity)

      } else { // color depends on already picked plugin values
        return getRelativePluginColor(
          pluginValue,
          mainPluginId.value == pluginId
            ? mainPluginValueOccurence.value
            : mainGroupPluginValueOccurence.value, opacity
        )
      }
    }
    else return getColorWithOpacity(opacity)
  }

  function getPrimarySpanColorInput(span: Span) {
    const spanPlugins = span.plugins as unknown as
      | Record<string, PluginAutocompleteValueDTO[] | undefined>
      | undefined

    const mainPluginKey = mainPluginIndex.value

    if (!mainPluginKey) {
      return {
        pluginId: mainPluginId.value,
        pluginValue: undefined
      }
    }

    const parentPlugin = pluginList.value.find(
      plugin => plugin.id === mainPluginId.value
    )

    if (!parentPlugin) {
      return {
        pluginId: mainPluginId.value,
        pluginValue: spanPlugins?.[mainPluginKey]?.[0]
      }
    }

    const parentKey = readPluginValues(parentPlugin)
    if (!parentKey) {
      return {
        pluginId: parentPlugin.id,
        pluginValue: undefined
      }
    }

    const rawTypes = spanPlugins?.[parentKey]

    if (!Array.isArray(rawTypes) || rawTypes.length === 0) {
      return {
        pluginId: parentPlugin.id,
        pluginValue: undefined
      }
    }

    const optionOrder =
      pluginOptionsList.value.find(
        pluginOptions => pluginOptions.id === parentPlugin.id
      )?.data ?? []

    const selectedTypes = [...rawTypes].sort((typeA, typeB) => {
      const indexA = optionOrder.findIndex(
        option => option.ext_id === typeA.ext_id
      )

      const indexB = optionOrder.findIndex(
        option => option.ext_id === typeB.ext_id
      )

      if (indexA === -1) return 1
      if (indexB === -1) return -1

      return indexA - indexB
    })

    const primaryType = selectedTypes[0]
    let ownerOption

    const ownerPlugin = pluginList.value.find(plugin => {
      if (plugin.display_zone !== 'span_modal_left') {
        return false
      }

      const pluginKey = readPluginValues(plugin)

      if (span?.plugins?.[pluginKey] === undefined) {
        return false
      }

      const options =
        pluginOptionsList.value.find(
          entry => entry.id === plugin.id
        )?.data ?? []

      ownerOption = options.find(
        option =>
          option.label === primaryType.label &&
          option.ext_id === primaryType.ext_id
      )

      return Boolean(ownerOption)
    })

    return {
      pluginId: ownerPlugin?.id ?? parentPlugin.id,
      pluginValue: ownerOption ?? primaryType
    }
  }

  function applySpan(spanOrId: number | Span, label?: string) {

    let span: Span
    let spanId: number

    if (typeof spanOrId == "number") {
      spanId = spanOrId
      span = spanArray.value[spanId]
    }
    else {
      span = spanOrId
      spanId = span.id
    }

    if (!span) return
    removeSpanFromDOM(span)
    span.deletedItems = deletedNum.value ? markRaw(deletedNum.value) : span.deletedItems
    if (label) span.label = label
    deletedNum.value = null

    if (span?.plugins[mainPluginIndex.value] && (span?.plugins[mainPluginIndex.value]?.[0]) !== undefined && !createdPluginOptionsList.value.some(p => p.id === span?.plugins[mainPluginIndex.value]?.[0]?.id)) {
      createdPluginOptionsList.value.push((span?.plugins[mainPluginIndex.value])?.[0])
    }

    const {
      pluginId: primaryColorPluginId,
      pluginValue: primaryColorPluginValue
    } = getPrimarySpanColorInput(span)

    const primaryColorPluginValues = primaryColorPluginValue
      ? [primaryColorPluginValue]
      : []

    const [spanBorderColor, spanBackgroundColor] = [
      createSpanColorPalette(
        primaryColorPluginId,
        primaryColorPluginValues,
        1
      ),
      createSpanColorPalette(
        primaryColorPluginId,
        primaryColorPluginValues
      )
    ]

    span.nodes.forEach((element: HTMLDivElement, elementIndex: number) => {
      styleNode(element, span, elementIndex, { spanBorderColor, spanBackgroundColor })
    })
    initPluginValues(pluginList.value)
  }

  function styleHeadNode(element: HTMLDivElement, bgElement: HTMLDivElement, color: string, borderColor: string, span: Span, plugins: PluginAutocompleteValueDTO[]) {
    const spanId = span.id
    bgElement.classList.add('border-l-2')
    bgElement.style.borderRadius = "4px 0px 0px 4px"
    const tag = document.createElement('tag')
    const tag_label = plugins ? plugins[0]?.tag_label : "Span"
    tag.innerText = tag_label || plugins?.map(spanPlugin => spanPlugin.label).join(', ') || ''
    tag.classList.add('absolute', 'px-2', 'py-1', 'font-bold', 'top-[-20px]', 'text-[0.75rem]', 'cursor-pointer', 'leading-[0.8]', 'truncate', 'w-max', 'max-w-[80px]', 'border-2', 'rounded', 'text-text')
    tag.style.left = '0px'
    tag.draggable = true
    tag.style.backgroundColor = color
    tag.style.borderColor = borderColor
    tag.setAttribute('spanId', spanId)
    tag.style.zIndex = '50'

    //  Pastille verte/jaune
    const mainPlugin = pluginList.value.find(p => p.id == mainPluginId.value)
    const isVerifiable = (() => {
      if (!mainPlugin) return false
      if (mainPlugin.available_plugins && Object.keys(mainPlugin.available_plugins).length !== 0) {
        const pluginName = mainPlugin.available_plugins?.[plugins?.[0]?.ext_id]
        const pluginConfig = pluginList.value.find(p => p.name == pluginName)
        return pluginConfig?.display_config?.is_verifiable ?? false
      }
      return mainPlugin?.display_config?.is_verifiable ?? false
    })()

    if (isVerifiable) {
      const dot = document.createElement('span')
      const isVerified = span.verified
      dot.style.display = 'inline-block'
      dot.style.width = '8px'
      dot.style.height = '8px'
      dot.style.marginRight = '2px'
      dot.style.borderRadius = '50%'
      dot.style.flexShrink = '0'
      dot.style.backgroundColor = '#FCDB00'
      dot.style.border = '1px solid black'
      if (!isVerified) {
        tag.prepend(dot)
      }
    }

    element.appendChild(tag)
    tag.addEventListener('dragstart', event => {
      event.dataTransfer.setData('span', spanId)
    })
    tag.addEventListener('contextmenu', (event: MouseEvent) => {
      event.stopPropagation()
      event.preventDefault()
      spanMenu.value?.hide()
      if (isVerifiable) {
        tagContextMenuEvent.value = event
        tagContextMenuSpan.value = span
      }
      else {
        spanMenuSelected.value = spanId
        spanMenu.value.show(event)
      }
    })
    scheduleOverlapPass(tag)
  }

  /**
    * Queue `tag` for the next overlap resolution pass
    *
    * @description Measuring a tag right after appending it forces a synchronous layout.
    * Applying spans in a row (see {appendAllSpansToDOM}) therefore alternated a write and a
    * read on every single span, and each read reflowed the whole transcription. Batching the
    * measures in a microtask lets all the spans be inserted first and measured afterwards,
    * still before the next paint.
    *
    * @param tag The freshly appended tag to position
    *
    * @return void
    **/
  function scheduleOverlapPass(tag: HTMLDivElement) {
    pendingTags.add(tag)
    if (overlapPassScheduled) return
    overlapPassScheduled = true
    queueMicrotask(runOverlapPass)
  }

  /**
    * Position every tag queued by {scheduleOverlapPass} so that it does not overlap its neighbours
    *
    * @return void
    **/
  function runOverlapPass() {
    overlapPassScheduled = false
    const tags = [...pendingTags].filter(tag => tag.isConnected)
    pendingTags.clear()

    // Read phase: all the rects are measured before any write, so the whole batch costs a single layout
    const measures = tags.map(tag => ({
      tag,
      coord: tag.getBoundingClientRect(),
      offset: parseFloat(tag.style.left) || 0
    }))

    // Write phase
    for (const measure of measures) {
      const tag = measure.tag
      // A previous iteration may have moved this tag, its cached rect is then outdated
      const hasMoved = (parseFloat(tag.style.left) || 0) !== measure.offset
      const tagCoord = hasMoved ? tag.getBoundingClientRect() : measure.coord

      // Check for existing tag being overlap by the new tag on the LEFT side
      let elements = document.elementsFromPoint(tagCoord.x, tagCoord.y)
      const overlapingTags = elements.filter(element => element.tagName == "TAG" && element != tag)
      avoidOverlap(tag, overlapingTags)

      // Check for existing tag being overlap by the new tag on the RIGHT side
      elements = document.elementsFromPoint(tagCoord.right + 50, tagCoord.y)
      const overlapingEndTags = elements.filter(element => element.tagName == "TAG" && element != tag)
      if (overlapingEndTags.length > 0) avoidOverlap(overlapingEndTags[0], [tag])
    }
  }

  function styleNode(element: HTMLDivElement, span: Span, nodeIndex: number, { spanBorderColor, spanBackgroundColor }) {
    if (span?.type == 'segment') return
    const spanId = span.id
    const color = spanBackgroundColor
    const borderColor = spanBorderColor
    const bgElement = document.createElement(`bg${spanId}`)
    bgElement.classList.add('absolute', 'min-w-full', 'h-[16px]', 'left-0', 'top-[-2px]', 'py-2', 'pointer-events-none')

    // add context menu listener to the word element
    element.addEventListener('contextmenu', (event) => {
      event.stopPropagation()
      event.preventDefault()
      tagOverlayPanel.value?.hide()
      spanMenuSelected.value = spanId
      spanMenu.value.show(event)
    })
    bgElement.style.backgroundColor = color
    bgElement.classList.add('border-y-2',)
    bgElement.style.borderColor = borderColor
    element.classList.add('relative', 'select-text', 'bg-[none]')
    if (nodeIndex == span.nodes.length - 1) {
      bgElement.classList.add('border-r-2', 'pr-4', 'rounded-r-sm')
    }
    if (nodeIndex == 0) {
      styleHeadNode(element, bgElement, color, borderColor, span, span.plugins[mainPluginIndex.value])
    }
    // Apply radius on every corner for 1 word span
    if (span.nodes.length == 1) bgElement.classList.add("rounded-sm")
    const existingBg = [...element.querySelectorAll('bg')]
    if (existingBg.length == 0) element.appendChild(bgElement)
    else {
      for (const [index, bg] of existingBg.entries()) {
        if (bg.style.backgroundColor == color) {
          break
        }
        if (index == existingBg.length - 1) {
          element.appendChild(bgElement)
        }
      }
    }
  }

  /**
    * Move the given `tag` element to the right until there is no more overlaping with any of the element in `avoidingTags` Array
    * @param movingTag The tag which will be moved horizontally
    * @param avoidingTags Array of tags which will be avoided
    *
    * @return void
    **/
  function avoidOverlap(movingTag: HtmlDivElement, avoidingTags: HtmlDivElement[]) {
    if (!movingTag || !avoidingTags) throw new Error('function avoidOverlap missing parameters')
    let debugCounter = 0
    while (avoidingTags.length > 0 && debugCounter < 10) {
      const otherTag = avoidingTags[0]
      const elementCoord = otherTag.getBoundingClientRect()
      movingTag.classList.remove('left-0')
      const tagParent = movingTag.parentElement?.getBoundingClientRect()
      const otherTagRight = elementCoord.right
      movingTag.style.left = `${(otherTagRight - tagParent.left)}px`

      const { x, y } = movingTag.getBoundingClientRect()
      avoidingTags = document.elementsFromPoint(x, y).filter(element => element.tagName == "TAG" && element != movingTag)
      debugCounter++

      if (debugCounter == 10) console.error('trop de call')
    }
  }

  function showDragPin({ originalEvent, item }: { originalEvent: Event, item: any }) {
    const nodes = spanArray.value[spanMenuSelected.value].nodes
    const rightDragPin = document.createElement('pinWrapper')
    rightDragPin.classList.add("h-full", "w-[10px]", 'absolute', 'cursor-ew-resize', 'flex', 'justify-center', 'top-0')
    rightDragPin.draggable = true
    rightDragPin.textContent = ' '
    const leftDragPin = rightDragPin.cloneNode() as HTMLDivElement
    nodes.forEach((span: HTMLDivElement, index: number) => {
      if (index == 0) {
        const visualPin = document.createElement('pin')
        visualPin.classList.add("h-full", "bg-accent", "w-[3px]",)
        leftDragPin.classList.add('left-[-5px]', 'z-20')
        leftDragPin.addEventListener('dragstart', event => recordSpanId(event, 'left'))
        leftDragPin.appendChild(visualPin)
        span.appendChild(leftDragPin)
      }
      if (nodes.length - 1 == index) {
        const visualPin = document.createElement('pin')
        visualPin.classList.add("h-full", "bg-accent", "w-[3px]",)
        rightDragPin.classList.add('right-[-5px]', 'z-20')
        rightDragPin.addEventListener('dragstart', event => recordSpanId(event, 'right'))
        rightDragPin.appendChild(visualPin)
        span.appendChild(rightDragPin)
      }
      spansChanged.value = true
    })

    originalEvent.stopPropagation()

    // clicking anywhere once the pin are visible hide them
    window.addEventListener('click', (clickEvent: Event) => {
      if ((clickEvent.target as Node).nodeName != "PINWRAPPER") hideDragPin()
    }, { once: true })

  }


  function hideDragPin(span?: Span) {
    const nodes = span?.nodes ?? spanArray.value[spanMenuSelected.value].nodes
    nodes.forEach((node: HTMLDivElement) => {
      node.querySelector('pin')?.remove()
      node.querySelector('pinWrapper')?.remove()
    })
  }

  function extractTextFromSpanNodes(nodesArray: Array<Node> | null): string | null {
    if (!nodesArray) return null;
    return nodesArray.map(node => extractTextFromSpan(node)).join(' ')
      .replace(/ ?([-–—''']) ?/g, '$1')
  }


  /**
   * Callback invoked after text has been highlighted in dedicated area
   * Allow the creation of span
   */
  const handleSelectionV2 = ({
    event,
    type,
    segmentIndex
  }: {
    event: MouseEvent
    type?: string
    segmentIndex?: number
  }): { span: Span } => {
    const currentSelection = window.getSelection()
    if (currentSelection && currentSelection.toString() !== '') {
      event?.stopPropagation()
      if (options.unlabelled_span || labelSelected.value.length != 0) {
        const nodes = ExtractNodesFromCurrentSelection() as Element[]
        const throwSpanError = () => {
          const error = new Error(
            t('error.title.impossibleAction'),
            { cause: t('span.highlight.errors.emptySpan') }
          )
          nuxtApp.$handleApiError(error)
          throw error
        }
        if (nodes.length == 0) return throwSpanError()
        const tcin = nodes[0].getAttribute('tcin')
        const tcout = nodes[nodes.length - 1].getAttribute('tcout')
        if (!tcin || !tcout) return throwSpanError()
        const id = unref(spanCount.value)
        return { span: { id, nodes, tcin, tcout, deletedItems: 0, plugins: [], type: type ?? undefined, segmentIndex: segmentIndex ?? undefined } }
      }
    }
  }

  /**
      * Reccursivly go through the Document object and aggregate sibling nodes from a given node to return them in an array
        * @param startNode Starting node for seeking sibling nodes
        * @param value Number of sibling you seek. Can be either positive if you seek next siblings, or negative to look for previous siblings
        * @return The array of sibling which length equal `value`, or empty array if `value` was 0
  **/
  function reccursiveSibling(startNode: ChildNode | null, value: number): (ChildNode | null)[] {
    if (value == 0 || startNode == null) return []
    if (value > 0) return startNode.nextSibling && startNode.nextSibling.nodeType == 1 ? [startNode.nextSibling].concat(reccursiveSibling(startNode.nextSibling, value - 1)) : []
    else return startNode.previousSibling && startNode.previousSibling.nodeType == 1 ? reccursiveSibling(startNode.previousSibling, value + 1).concat([startNode.previousSibling]) : []
  }

  function saveSpan(local) {
    local = [...local.filter(el => el?.sublocalisations), ...spanArray.value.map(span => span ? formatSpan(span) : undefined)]
    return local
  }

  /**
   * Create a `Range` spanning the nodes between the span timecodes
   * Used to display imported or already saved spans
   *
   * @param span The span whose nodes needs to be covered
   *
   * @return {Range | null} The range covering the span nodes, or null if its timecodes are not in the DOM
   */
  const createSpanRange = (span: Span): Range | null => {
    const wrapper = findWordWrapper(span)
    const startNode = findWordNode(`[tcin="${span.tcin}"]`, wrapper)
    const endNode = findWordNode(`[tcout="${span.tcout}"]`, wrapper)
    if (!startNode || !endNode) return null
    const range: Range = new Range()
    range.setStartBefore(startNode)
    range.setEndAfter(endNode)
    return range
  }

  /**
   * Index the word wrappers with the timecode range they hold
   *
   * @description Lets {createSpanRange} scope its lookups to a single segment. An unqualified
   * `[tcin]` selector has no fast path, so `document.querySelector` scans the document in tree
   * order until it matches: measured at 735µs per lookup on a 34 000 words transcription, against
   * 10µs once scoped. Wrappers holding non numeric timecodes - the title ones, which keep the raw
   * `00:00:12.480` form - are dropped, spans never target them.
   *
   * @return void
   */
  function buildWordWrapperIndex() {
    wordWrapperIndex = [...document.querySelectorAll<HTMLElement>('span-transcription-wrapper')]
      .map(wrapper => {
        const words = wrapper.querySelectorAll('[tcin]')
        return {
          wrapper,
          firstTc: Number(words[0]?.getAttribute('tcin')),
          lastTc: Number(words[words.length - 1]?.getAttribute('tcout'))
        }
      })
      .filter(entry => !Number.isNaN(entry.firstTc) && !Number.isNaN(entry.lastTc))
  }

  /**
   * Retrieve the wrapper holding the words of `span`, if the index of the current batch knows it
   *
   * @param span The span to locate
   *
   * @return {HTMLElement | null} The wrapper holding the span, or null outside of a batch
   */
  function findWordWrapper(span: Span): HTMLElement | null {
    const tcin = Number(span.tcin)
    if (!wordWrapperIndex || Number.isNaN(tcin)) return null
    return wordWrapperIndex.find(entry => tcin >= entry.firstTc && tcin <= entry.lastTc)?.wrapper ?? null
  }

  /**
   * Retrieve a word node, searching `wrapper` first and the whole document as a fallback
   *
   * @param selector The timecode selector to match
   * @param wrapper The wrapper to search first, if known
   *
   * @return {Node | null} The matching node, or null if the timecode is not in the DOM
   */
  function findWordNode(selector: string, wrapper: HTMLElement | null): Node | null {
    return (wrapper?.querySelector(selector) ?? document.querySelector(selector)) as Node | null
  }

  /**
   * Extract text `Element` from the DOM based on the current selection
   *
   * @return {Node[]} The array of `Node` that represent one span
   */
  function ExtractNodesFromCurrentSelection(): Node[] {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return []
    const range = selection.getRangeAt(0)
    const container = findTranscriptionContainer(range)
    // A selection made outside the transcription is left untouched
    if (!container) return []
    selection.removeAllRanges()
    return collectNodesInRange(container, range)
  }

  /**
   * Extract text `Element` from the DOM based on a `Range`
   *
   * @param range The range covering the wanted nodes
   *
   * @return {Node[]} The array of `Node` that represent one span
   */
  function extractNodesFromRange(range: Range): Node[] {
    const siblingNodes = collectSiblingNodesInRange(range)
    if (siblingNodes) return siblingNodes

    const container = findTranscriptionContainer(range)
    if (!container) return []
    return collectNodesInRange(container, range)
  }

  /**
   * Collect the word nodes of a range whose boundaries are both children of the same word wrapper
   *
   * @description The `TreeWalker` used by {collectNodesInRange} has to visit every word of the
   * walked segment and run `Range.intersectsNode` on each one, which compares node positions in
   * the tree. A range built by {createSpanRange} keeps its boundaries as child offsets of the
   * wrapper, so the wanted nodes can be read straight from `childNodes` instead, visiting only
   * the nodes of the span itself.
   *
   * @param range The range covering the wanted nodes
   *
   * @return {Node[] | null} The word nodes, or null if the range is not held by a single wrapper
   */
  function collectSiblingNodesInRange(range: Range): Node[] | null {
    const wrapper = range.startContainer
    // A range spread over several segments, or bounded by text nodes, is left to the TreeWalker
    if (wrapper.nodeName !== "SPAN-TRANSCRIPTION-WRAPPER" || range.endContainer !== wrapper) return null

    const selectedNodes: Node[] = []
    for (let index = range.startOffset; index < range.endOffset; index++) {
      const node = wrapper.childNodes[index]
      // Same filtering as the TreeWalker: only the word divs, tag/bg/pin elements are ignored
      if (node?.nodeName === "DIV" && !(node as Element).hasAttribute("data-ignore-selection")) selectedNodes.push(node)
    }
    return selectedNodes
  }

  /**
   * Climb the DOM from the range boundaries up to the transcription root
   *
   * @param range The range to locate
   *
   * @return {HTMLElement | null} The transcription root, or null if `range` is outside of it
   */
  function findTranscriptionContainer(range: Range): HTMLElement | null {
    let container = range.commonAncestorContainer as HTMLElement
    while (container && container.nodeName !== "SPAN-TRANSCRIPTION-WRAPPER" && container.firstElementChild?.nodeName !== "TRANSCRIPTION-CONTAINER") {
      container = container.parentNode as HTMLElement
    }
    return container
  }

  /**
   * Walk `container` and collect every word `Node` intersecting `range`
   *
   * @param container The root of the walk
   * @param range The range the collected nodes must intersect
   *
   * @return {Node[]} The array of `Node` that represent one span
   */
  function collectNodesInRange(container: HTMLElement, range: Range): Node[] {
    const selectedNodes: Node[] = []

    const treeWalker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode: (node) => {
          // On parcourt uniquement les noeuds qui intersectionnent la selection de l'utilisateur
          if (range.intersectsNode(node)) {
            // Si le noeud est un wrapper on le skip et on passe a ses descendants
            if (node.nodeName === "SPAN-TRANSCRIPTION-WRAPPER" || node.nodeName === "TRANSCRIPTION-CONTAINER") {
              return NodeFilter.FILTER_SKIP
            }
            if (
              node instanceof Element &&
              node.hasAttribute("data-ignore-selection")
            ) {
              return NodeFilter.FILTER_REJECT
            }
            //Si le noeud est une div, on le parcourt, sinon (tag, border, bg... ) on le rejette
            return node.nodeName === "DIV" ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
          }
          return NodeFilter.FILTER_REJECT
        }
      }
    )

    while (treeWalker.nextNode()) {
      selectedNodes.push(treeWalker.currentNode)
    }

    return selectedNodes
  }

  const formatSpan = (span: typeof spanArray.value[0]) => {
    if ((span as Span)?.nodes) {
      const spanJson = _.cloneDeep(span) as Span
      spanJson.text = extractTextFromSpanNodes(spanJson.nodes)
      return _.omit(spanJson, 'nodes')
    }
    return span
  }




  /**
   * Parse `spanArray` and append each span into the transcription
   *
   * @description Uses type predicate {isSpan} to determine which span to append
   */
  function appendAllSpansToDOM() {
    buildWordWrapperIndex()
    try {
      spanArray.value.forEach((span) => {
        if (!isSpan(span)) return
        span.verified = span.verified ?? false
        assignPluginIds(span)
        applySpan(addNodesToSpan(span))
      })
    } finally {
      // The index must not outlive the batch: it points at nodes that span edits replace
      wordWrapperIndex = null
    }
  }

  /**
   * Stamp the plugin items of `span` with the id of the plugin owning them
   *
   * @description The main plugin can delegate the span to one of its children, named by the
   * `available_plugins` entry matching the span `ext_id`. The items then belong to that child,
   * otherwise they stay on the main plugin and are owned by the span itself.
   *
   * @param span The span whose plugin items need a `plugin_id`
   *
   * @return void
   */
  function assignPluginIds(span: Span) {
    const mainPlugin = pluginList.value.find(p => p.id == mainPluginId.value)
    if (!mainPlugin?.available_plugins) return

    const selectedAvailablePluginName = mainPlugin.available_plugins[(span?.plugins[mainPluginIndex.value])?.[0]?.ext_id]
    if (!selectedAvailablePluginName) return

    const childPlugin = mainPlugin.children?.find(child => child.name === selectedAvailablePluginName)
    if (childPlugin != undefined) stampPluginId(span, childPlugin.data_property, childPlugin.id)
    else stampPluginId(span, mainPlugin.data_property, span.id)
  }

  /**
   * Set `pluginId` on every item held by the `dataProperty` plugin of `span`
   *
   * @param span The span holding the items
   * @param dataProperty The plugin property holding the items
   * @param pluginId The id to stamp on each item
   *
   * @return void
   */
  function stampPluginId(span: Span, dataProperty: string, pluginId: number) {
    const items = span.plugins[dataProperty]
    if (!Array.isArray(items)) return
    span.plugins[dataProperty] = items.map(item => ({ ...item, plugin_id: pluginId }))
  }


  /**
   * Retrieve an array of `Node` from DOM and add them to `span`
   *
   * @param span The targetted span
   *
   * @return {Span} The span with new `nodes` Property
   */
  function addNodesToSpan(span: Span): Span {
    const range = createSpanRange(span)
    span.nodes = range ? extractNodesFromRange(range) : []
    return span
  }

  /**
   * Parse the `locals` array and extract spans related objects (spans & groups) to store theme separately
   * If there is no annotation, fill the `spanArray` with the default "empty span"
   *
   * @return {Promise} that resolve when the parsing is done. Used as an async dependencies for parent component
   */
  async function loadSpan(locals: any) {

    await nextTick()

    const result: Array<Span | SpanGroup | VirtualSpan | null> = []
    locals.value.forEach(segment => {
      if (((!segment?.sublocalisations) && (segment?.property?.[0]?.key == "entityType")) || !segment?.data) {
        result[segment?.id] = segment
      }
    })

    // keep default spanArray value on first loading
    if (!_.isEqual(result, [])) {
      spanArray.value = result
    }
    else { // add the default span content if result is null
      spanArray.value = [{ id: 0, label: "", plugins: [] }]
    }

  }

  const onDeleteSpan = ({ index }: { index: number }) => {
    removeSpanFromDOM(index)
    spanArray.value[index] = null

  }

  function openSpanMenu(event: MouseEvent, span: any) {
    event.preventDefault()
    event.stopPropagation()
    tagOverlayPanel.value?.hide()
    spanMenuSelected.value = span.id

    // Span rows carry their own role but aren't opened inside a group; reset the
    // group context so the form doesn't inherit stale values from a previous
    // virtual-span menu (see `getContextMenuAvailableOptions(..., true)`).
    spanRole.value = span?.role
    selectedGroupVirtual.value = undefined
    mainGroupPluginIndexVirtual.value = undefined

    contextMenuModel.value = span?.type == 'segment'
      ? contextMenuOptionsSegment.value
      : contextControlPanelMenuOptions.value
    spanControlPanelMenu.value.show(event)
  }

  function openReadMenu(event: MouseEvent, span: any) {
    event.preventDefault()
    event.stopPropagation()
    tagOverlayPanel.value?.hide()
    spanMenuSelected.value = span.id
    spanControlPanelMenu.value.show(event)
  }

  const resetSpansChanged = () => {
    spansChanged.value = false
  }

  function selectionCallback(event) {
    if (getStepSettings.value.actions.includes(SpanAction.ADD)) return handleSelectionV2(event)
  }

  function applySpanNoColor(spanOrId: number | Span, label?: string) {
    let span: Span
    let spanId: number

    if (typeof spanOrId === "number") {
      spanId = spanOrId
      span = spanArray.value[spanId]
    } else {
      span = spanOrId
      spanId = span.id
    }

    if (!span) return

    removeSpanFromDOM(span)

    span.deletedItems = deletedNum.value ?? span.deletedItems

    if (label) span.label = label
    deletedNum.value = null
    if (span?.plugins[mainPluginIndex.value] && (span?.plugins[mainPluginIndex.value]?.[0]) !== undefined && !createdPluginOptionsList.value.some(p => p.id === span?.plugins[mainPluginIndex.value]?.[0]?.id)) {
      createdPluginOptionsList.value.push((span?.plugins[mainPluginIndex.value])?.[0])
    }
    initPluginValues(pluginList.value)
  }

  return {
    getContextMenuAvailableOptions,
    focusGroup, 
    saveSpan, 
    extractTextFromSpanNodes,
    dragData,
    showDragPin,
    reccursiveSibling,
    deleteSpan, 
    loadSpan, 
    newFocus, 
    handleDrop, 
    recordSpanId,
    spanForm,
    op, 
    spanMenuSelected,   
    applySpan,
    spanMenu, 
    spanArray, 
    selectionCallback, 
    onDeleteSpan, 
    spanClicked,
    linkMode, 
    labelSelected,
    isForResearch,
    deletedNum,
    
    affectPluginValues,
    initPluginValues,
    pluginValues,
    contextMenuOptions, 
    mainPluginId, 
    createSpanColorPalette,
    readPluginValues,
    mainPluginIndex,
    mainPlugin,
    createdPluginOptionsList,
    contextControlPanelMenuOptions,
    contextMenuOptionsSegment, 
    spanControlPanelMenu, 
    spanControlPanelMenuSegment, 
    appendAllSpansToDOM, 
    isSpan, 
    isSpanGroup, 
    isVirtualSpan,
    spanRole,
    selectedGroupVirtual,
    mainGroupPluginIndexVirtual,
    hideDragPin,
    spansChanged, 
    resetSpansChanged, 
    applySpanNoColor, 
    segmentForm,
    tagContextMenuEvent,
    tagContextMenuSpan,
    contextMenuModel,
    openSpanMenu,
    tagOverlayPanel,
    contextMenuReadOptions,
    openReadMenu,
    isSpanManagementMenuOpen,
  }
}



/**
 * @param initialization True for forcing the creation of a new instance
  **/
export default function (initialization?: boolean) {
  if (!spanServiceInstance || initialization) spanServiceInstance = createSpanService()
  return spanServiceInstance
}

