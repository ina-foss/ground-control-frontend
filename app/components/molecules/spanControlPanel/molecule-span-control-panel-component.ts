import _ from 'lodash'
import AtomSpanTag from './AtomSpanTag.vue'
import { DisplayZone, SpanMode, type PluginAutocompleteValueDto, type PluginWithIdDto } from '~/api/generate'
import draggable from 'vuedraggable';
import AtomSpanForm from "~/components/atoms/spanForm/AtomSpanForm.vue";
import {useService} from "~/composables/useService";
import AtomDialogFilterGroup from "~/components/atoms/dialogFilterGroup/atomDialogFilterGroup.vue";
import MoleculeDialogConfirm from "~/components/molecules/moleculeDialogConfirm/molecule-dialog-confirm-component";
import AtomSpanPopover from '~/components/atoms/transcriptionSpan/AtomSpanPopover.vue';
import {useI18n} from "#i18n"
import type { Span, SpanType } from '~/types/span';
import { isSpan, resolveSpanTypeTag } from '~/utils/span'

const findOptionDataById = (
    entries: { data: PluginAutocompleteValueDto[]; id: number }[],
    id: number
) => entries.find(entry => entry.id === id)?.data ?? []

type TypeOption = { label: string; ext_id: string }

const findTypeOwnerOption = (options: TypeOption[], type: TypeOption) =>
    options.find(
        option => option.label === type.label && option.ext_id === type.ext_id
    )

export default defineComponent({
  name:"MoleculeSpanControlPanel",
  components: {MoleculeDialogConfirm, AtomDialogFilterGroup, AtomSpanForm, AtomSpanTag,draggable,AtomSpanPopover},
  emits: ['update:spansChanged'],
  props: {
    isAnnotationEditable: {
      type: Boolean,
      default: false,
    },
    isEvaluatedSpan: { type: Boolean, default: false }
  },
  setup(props,{emit,expose}){
    const {isAnnotationEditable, isEvaluatedSpan } = props
    const { getStepSettings } = storeToRefs(useRefreshStore())


    const isMulti = computed(
        () => getStepSettings.value?.mode === SpanMode.MULTI
    )


    const { t } = useI18n()


    const {
      spanOnlyArray,
      focusGroup,
      readPluginValues,
      mainPluginIndex,
      extractTextFromSpanNodes,
      spanForm,
      segmentForm,
      spanArray,
      newFocus,
      isForResearch,
      createSpanColorPalette,
      mainPluginId,
      createdPluginOptionsList,
      contextControlPanelMenuOptions,
      spanControlPanelMenu,
      spanMenuSelected,
      applySpan,
      applySpanNoColor,
      spanRole,
      selectedGroupVirtual,
      mainGroupPluginIndexVirtual,
      contextMenuModel,
      openSpanMenu,
      openReadMenu,
      isSpanManagementMenuOpen,
      getContextMenuAvailableOptions,
    } = useSpanService()


    const availableContexteMenuOptions = computed(() => getContextMenuAvailableOptions(isAnnotationEditable, true))

    const { pluginList } = storeToRefs(usePluginStore())
    const { getPluginList, getAllPluginOptionList } = usePluginStore()
    const handleSegmentClick  = inject('handleSegmentClick')

    const blocks = ref([
      { id: 'span', key: 'span' },
      { id: 'currentGroup', key: 'currentGroup' },
      { id: 'groupsList', key: 'groupsList' }
    ]);
    const groupDeleted = ref<SpanGroup | null>(null)
    const unauthorizedSpanDropped = ref(false);
    const authorizedGroupList = ref<string[]>([])
    const spanFilter = ref<
        PluginAutocompleteValueDto | PluginAutocompleteValueDto[] | null
    >(null)
    const groupFilter = ref()
    const spanLinkFilter = ref()
    const spanFormRef = ref<InstanceType<typeof AtomSpanForm> | null>(null)
    const spanTypesPopover = ref()
    const hoveredSpan = ref<Span | null>(null)
    const showUnverifiedOnly = ref(false)
    const panelCollapseController = reactive({
      spanList: true,
      currentGroup: true,
      groupList: true,
    })


    function showPanel(...panel : string[] | undefined){
      if(!panel){
        throw new Error('panel is not defined')
      }
      panel.forEach(pan=>{ if(Object.keys(panelCollapseController).includes(pan)){
        panelCollapseController[pan] = false
      }
      else throw new Error('incorrect panel name')
      })
    }

    const deleteDialogVisible = ref(false)
    watchEffect(()=>{
      if(groupDeleted.value && !deleteDialogVisible.value) deleteDialogVisible.value = true
      else if( !groupDeleted.value && deleteDialogVisible.value ) deleteDialogVisible.value = false
    })

    const groupFilledFilter = ref()

    const layout = ref('grid')

    function openVirtualSpanMenu(event: MouseEvent, span: any) {
      event.preventDefault()
      event.stopPropagation()

      spanMenuSelected.value = span.spanId
      spanRole.value=span.role
      selectedGroupVirtual.value=selectedGroup.value
      mainGroupPluginIndexVirtual.value=mainGroupPluginIndex.value

      spanControlPanelMenu.value.show(event)
    }
    const mainGroupPluginId = computed(()=>{
      return pluginList.value.find(plugin=>plugin.display_zone==DisplayZone.GROUP_MODAL)?.id
    })

    const hasPanelsBelow = computed(() => {
      if (!(isForResearch.value && mainGroupPluginId.value)) {
        return false
      }

      const spanIndex = blocks.value.findIndex(
          block => block.key === 'span'
      )

      if (spanIndex === -1) {
        return false
      }

      return blocks.value
          .slice(spanIndex + 1)
          .some(
              block =>
                  block.key === 'currentGroup' ||
                  block.key === 'groupsList'
          )
    })

    const mainGroupPluginIndex = computed(()=> readPluginValues(pluginList.value.find(p=>p.id == mainGroupPluginId.value)))
    const groupIsSelected = computed(()=> newFocus?.value != null && !spanArray?.value[newFocus?.value]?.tcin)

    const groupLayoutSytle= computed(()=>
        layout.value == 'grid' ? 'repeat(auto-fit,minmax(150px,1fr))' : 'repeat(1fr)'
    )

    watch(
        () => spanOnlyArray.value.length,
        (length) => {
          panelCollapseController.spanList = length === 0
        },
        { immediate: true }
    )
    const spanCurrentGroupArray = computed(()=>
        spanArray.value
            .filter((span: Span) => (span))
            .sort((a : Span,b : Span)=> unixToTimestamp(a.tcin) - unixToTimestamp(b.tcin))
    )

    const isSpanLinked = (span: Span): boolean =>
        groupArray.value.some(group =>
            group.spans.some(s => s.spanId === span.id)
        );

    const isSpanUnlinked = (span: Span): boolean =>
      groupArray.value.every(group =>
        group.spans.every(s => s.spanId !== span.id)
      )

    const matchesSpanFilter = (span: Span): boolean => {
      const selectedFilters = Array.isArray(spanFilter.value)
          ? spanFilter.value
          : spanFilter.value
              ? [spanFilter.value]
              : []

      if (selectedFilters.length === 0) return true

      const availableTypes = visiblePluginTypes.value

      const allTypesSelected =
          availableTypes.length > 0 &&
          availableTypes.every(option =>
              selectedFilters.some(filter => filter.id === option.id)
          )

      if (isMulti.value && allTypesSelected) return true

      return _.some(
          span?.plugins?.[mainPluginIndex.value],
          item => selectedFilters.some(filter => _.isEqual(item, filter))
      )
    }

    const matchesLinkFilter = (span: Span): boolean => {
      if (!spanLinkFilter.value) return true;

      const mode = spanLinkFilter.value.value;

      if (mode === 'linked') return isSpanLinked(span);
      if (mode === 'unlinked') return isSpanUnlinked(span);

      return true;
    }

    const matchesVerificationFilter = (span: Span): boolean => {
      if (!showUnverifiedOnly.value) return true;
      if (span.verified) return false;

      const mainPlugin = pluginList.value.find(
          x => x.id === mainPluginId.value
      );

      if (!mainPlugin) return false;

      const availablePlugins = mainPlugin.available_plugins;

      if (availablePlugins?.length) {
        const extId = span?.plugins?.[mainPluginIndex.value]?.[0]?.ext_id;

        const pluginName = availablePlugins?.[extId];

        const pluginConfig = pluginList.value.find(
            x => x.name === pluginName
        );

        return pluginConfig?.display_config?.is_verifiable === true;
      }

      return mainPlugin.display_config?.is_verifiable === true;
    }

    const visibleSpanOnlyArray = computed<Span[]>(() =>
        spanOnlyArray.value
            .filter(matchesSpanFilter)
            .filter(matchesLinkFilter)
            .filter(matchesVerificationFilter)
    );
    const visiblePluginTypes = computed(() => {
      const options = _.uniqWith(spanOnlyArray.value.flatMap(span => span.plugins?.[mainPluginIndex.value] ?? []),_.isEqual);
      return options;
    })

    const hasVerifiablePlugin = computed(() => {
      const mainPlugin = pluginList.value.find(x => x.id == mainPluginId.value)
      if (!mainPlugin) return false

      if (mainPlugin.available_plugins?.length !== 0) {
        return Object.values(mainPlugin.available_plugins ?? {}).some(pluginName => {
          const pluginConfig = pluginList.value.find(x => x.name == pluginName)
          return pluginConfig?.display_config?.is_verifiable === true
        })
      }

      return mainPlugin.display_config?.is_verifiable === true
    })
    const spanNone = computed(()=>
        spanArray.value.filter(span=>span && span.id == 0).pop()
    )

    const groupArray = computed<SpanGroup[]>(()=>
        spanArray.value
            .filter(span=> span && span.spans)
    )

    const isGroupFilled = (group): boolean => {
      const roles = group.plugins?.[mainGroupPluginIndex.value]?.[0]?.categories ?? [];

      return roles.every(role =>
          group.spans.some(span => _.isEqual(span?.role, role))
      );
    };
    const isGroupUnfilled = (group): boolean => {
      const roles = group.plugins?.[mainGroupPluginIndex.value]?.[0]?.categories ?? [];

      return roles.some(role =>
          group.spans.every(span => !_.isEqual(span?.role, role))
      );
    }
    const matchesGroupFilledFilter = (group): boolean => {
      if (!groupFilledFilter.value) return true;

      const mode = groupFilledFilter.value.value;

      if (mode === 'filled') return isGroupFilled(group);
      if (mode === 'unfilled') return isGroupUnfilled(group);

      return true;
    }
    const matchesGroupFilter = (group): boolean => {
      if (!groupFilter.value) return true;

      return _.some(
          group.plugins?.[mainGroupPluginIndex.value],
          item => item.id === groupFilter.value.id
      );
    }
    const visibleGroupArray = computed(() =>
        groupArray.value
            .filter(matchesGroupFilledFilter)
            .filter(matchesGroupFilter)
    )

    const sortedVisibleGroupArray = computed(() =>
        [...visibleGroupArray.value].sort((a, b) => b.id - a.id)
    )

    const selectedGroup = computed((oldValue)=>{
      const group =  _.find(groupArray.value,group => group?.id == newFocus.value)
      if(group) return group
      return oldValue ?? undefined
    })

    const mainPluginName = computed(() => {
      const plugin = pluginList.value.find(plugin => plugin.id == mainPluginId.value)
      return plugin?.display_config?.label || plugin?.name
    })
    const mainPluginData_property = computed(() => {
      const plugin = pluginList.value.find(plugin => plugin.id == mainPluginId.value)
      return plugin?.data_property
    })
    const mainGroupPluginName = computed(() => {
      const plugin = pluginList.value.find(plugin => plugin.id == mainGroupPluginId.value)
      return plugin?.display_config?.label || plugin?.name
    })

    const getGroupLabel = (group) => {
      if (group?.label) {
        return group.label
      }

      const span = group?.spans
          ?.filter(o => o?.role?.label === whichCategoryTriggerRename(group))
          .map(o => spanCurrentGroupArray.value.find(span => span.id === o.spanId))
          .sort((a, b) => {
            if (!a?.tcin) return 1
            if (!b?.tcin) return -1
            return a.tcin - b.tcin
          })?.[0]

      if (span?.label) {
        return span.label
      }

      return group?.plugins?.[mainGroupPluginIndex.value]?.[0]?.label
    }

    function handleGroupClick (id: number) {
      if(newFocus.value == id) newFocus.value = undefined

      else {
        newFocus.value = id
        document.querySelector('div')?.classList.add()
        showPanel('currentGroup')
      }
    }

    function previewSpanDrop (event : DragEvent) {
      const currentTarget : HTMLDivElement = event.currentTarget

      if (currentTarget.tagName.toLowerCase() == 'role-dropzone' && event.dataTransfer.getData('span') ) {
        const previewElement = document.createElement('preview')
        previewElement.textContent = '+'
        previewElement.classList.add( 'px-2', 'py-1' , 'font-bold', 'truncate' ,'w-[80px]','border',  'rounded', 'text-center', 'border-grey-400', 'leading-4')
        currentTarget.appendChild(previewElement)
      }

    }

    function handleCancelRemoveGroup(){
      groupDeleted.value = null
    }

    function switchGroupLayout(newLayout: string){
      if(layout.value != newLayout) layout.value = newLayout
    }


    function whichCategoryTriggerRename(group ){
      if (group){
        return  group.plugins?.[mainGroupPluginIndex.value]?.[0]?.categories.find(el=>el.options?.trigger_rename)?.label
      }
    }

    function handleRemoveGroup (targetGroup? : SpanGroup){
      if(!groupDeleted.value){
        groupDeleted.value = targetGroup
      }
      else{
        const removeId = spanArray.value.findIndex( group=> group == groupDeleted.value)
        if(removeId >= 0) spanArray.value[removeId] = undefined
        groupDeleted.value = null
        newFocus.value = undefined
        emit('update:spansChanged', true)
      }
    }

    function unpreviewSpanDrop (event: DragEvent)  {
      const currentTarget : HTMLDivElement = event.currentTarget
      if (currentTarget.tagName.toLowerCase() == 'role-dropzone' && event.dataTransfer.getData('span') ) {
        currentTarget.lastElementChild?.remove()
      }
    }

    const dropSpan = (event : DragEvent, group, category)=>{

      const target : HTMLDivElement = event.currentTarget
      target.querySelector('preview')?.remove()
      const spanId = event.dataTransfer.getData('span')
      if (spanId){
        const span = spanArray.value.find(span=>span?.id == parseInt(spanId))
        if(span?.label =="" || span?.plugins[mainPluginData_property.value]?.[0].label){
          let isAuthorized=false
          if(span?.label !=="")
            isAuthorized = category?.authorized_types?.includes(span?.plugins[mainPluginData_property.value]?.[0].label);

          if(isAuthorized || span?.label =="" || category?.authorized_types == undefined){
            if(!_.some(group.spans,span=>_.isEqual(span,{spanId: parseInt(spanId), role: category}))){
              group.spans.push({spanId: parseInt(spanId), role: category})
            }
          }
          else{
            authorizedGroupList.value=category?.authorized_types
            unauthorizedSpanDropped.value=!isAuthorized
          }
        }
      }
      emit('update:spansChanged', true)
    }

    function unlinkSpan (span:{spanId : number | string, role: {value : string, label: string } }, group: SpanGroup,){
      if(span && group){
        _.remove(group.spans,groupSpan => groupSpan == span )
        emit('update:spansChanged', true)
      }
    }

    onMounted(() => {
      const saved = localStorage.getItem('blocks-order')
      if (saved != "undefined" && saved != null) {
        blocks.value = JSON.parse(saved)
      }
    })

    watch(blocks, (newValue) => {
      if (newValue){ localStorage.setItem('blocks-order', JSON.stringify(newValue))}
    }, { deep: true })

    function openVirtualSpanForm() {
      const id = spanArray.value.length
      spanFormRef.value?.open({
        span: {id,label: "", plugins:[]},

        selectedGroup:selectedGroup.value,
        mainGroupPluginIndex:mainGroupPluginIndex.value,
      })
      emit('update:spansChanged', true)
    }

    function openGroupForm() {
      const id = spanArray.value.length
      spanFormRef.value?.open({
        span: {id,label: "", plugins:[],spans: []}
      })
    }
    const onSpanClick = (span) => {
      if(span?.tcin){
        handleSegmentClick?.({ tcin: span?.tcin,fromSpan:true})
      }
    }

    function showSpanTypesPopover(event: Event, span: Span): void {
      if (!isMulti.value || isSpanManagementMenuOpen.value) {
        return
      }

      hoveredSpan.value = span
      spanTypesPopover.value?.showSpanPopover(new CustomEvent('showSpanPopover',{detail:{event,span}}))
    }

    function hideSpanTypesPopover(): void {
      spanTypesPopover.value?.hideSpanPopover(new CustomEvent('showSpanPopover',{detail:{event}}))
    }

    function onSpanTypeContextMenu(): void {
      isSpanManagementMenuOpen.value = true
      hideSpanTypesPopover()
    }

    function onSpanManagementMenuHide(): void {
      isSpanManagementMenuOpen.value = false
    }


    function getSpanTypeDetails(span: Span) {
      const parentPlugin =
          span.type === 'segment'
              ? pluginList.value.find(
                  plugin =>
                      plugin.display_zone === DisplayZone.SPAN_MODAL_LEFT_SEGMENT &&
                      readPluginValues(plugin) === 'research_base_item'
              )
              : pluginList.value.find(
                  plugin => plugin.id === mainPluginId.value
              )

      if (!parentPlugin) {
        return []
      }

      const parentKey = readPluginValues(parentPlugin)

      const spanPlugins = span.plugins as unknown as
          | Record<string, unknown>
          | undefined

      const rawTypes = spanPlugins?.[parentKey]
      const optionOrder =
          getAllPluginOptionList.find(
              pluginOptions => pluginOptions.id === parentPlugin.id
          )?.data ?? []

      const selectedTypes = Array.isArray(rawTypes)
          ? [...rawTypes].sort((typeA, typeB) => {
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
          : []

      return selectedTypes.map(type => {

        const ownerZone =
            span.type === 'segment'
                ? DisplayZone.SPAN_MODAL_LEFT_SEGMENT
                : DisplayZone.SPAN_MODAL_LEFT

        let typeOwnerOption

        const typeOwnerPlugin = pluginList.value.find(plugin => {
          if (plugin.display_zone !== ownerZone) {
            return false
          }

          const pluginKey = readPluginValues(plugin)

          if (spanPlugins?.[pluginKey] === undefined) {
            return false
          }

          const pluginOptions = findOptionDataById(getAllPluginOptionList, plugin.id)

          typeOwnerOption = findTypeOwnerOption(pluginOptions, type)

          return Boolean(typeOwnerOption)
        })

        const commentChildName =
            typeOwnerPlugin?.available_plugins?.[type.ext_id]

        const commentChildPlugin =
            typeOwnerPlugin?.children?.find(
                child => child.name === commentChildName
            )
            ?? pluginList.value.find(
                plugin => plugin.name === commentChildName
            )

        const commentKey = commentChildPlugin
            ? readPluginValues(commentChildPlugin)
            : undefined

        const rawComment = commentKey
            ? spanPlugins?.[commentKey]
            : undefined

        const comment =
            typeof rawComment === 'string'
                ? rawComment.trim()
                : ''

        const colorPluginId =
            typeOwnerPlugin?.id ?? parentPlugin.id

        const colorPluginValue =
            typeOwnerOption ?? type

        const color = createSpanColorPalette(
            colorPluginId,
            [colorPluginValue],
            1
        )

        return {
          type,
          typeLabel: type.label || '',
          tagLabel: resolveSpanTypeTag(type.label, type.tag_label),
          color,
          colorPluginId,
          colorPluginValue,
          comment,
          commentKey
        }
      })
    }

    const contextMenuAssignedTypes = computed(() => {
      if (!isMulti.value || spanMenuSelected.value === undefined) {
        return []
      }

      const span = spanArray.value[spanMenuSelected.value]
      if (!isSpan(span)) return []

      const details = getSpanTypeDetails(span)
      return details.length >= 2 ? details : []
    })

    const spanContextMenuOptions = computed(() => {
      const actions = availableContexteMenuOptions.value

      return contextMenuAssignedTypes.value.length
        ? [
            {
              id: 'assigned-types',
              label: t('span.assignedTypes'),
              class: '!opacity-100 !cursor-default'
            },
            { separator: true },
            ...actions
          ]
        : actions
    })

    const isSelectedSpanFormOpen = computed(() => {
      const spanId = spanMenuSelected.value
      if (spanId === undefined) return false

      return [spanForm.value, segmentForm.value].some(
        form => form?.isEditingSpan?.(spanId),
      )
    })

    function findSpanTypeParent(
      span: Span,
      zone: DisplayZone,
    ): PluginWithIdDto | undefined {
      return span.type === 'segment'
        ? pluginList.value.find(plugin =>
            plugin.display_zone === zone &&
            readPluginValues(plugin) === 'research_base_item'
          )
        : pluginList.value.find(plugin => plugin.id === mainPluginId.value)
    }

    function getActiveChildKeys(
      owner: PluginWithIdDto,
      values: Record<string, unknown>,
    ): Set<string> {
      const activeKeys = new Set<string>()
      const mapping = owner.available_plugins as Record<string, string> | undefined
      if (!mapping) return activeKeys

      const selected = values[readPluginValues(owner)]
      const selections = (
        Array.isArray(selected) ? selected : [selected]
      ) as PluginAutocompleteValueDto[]

      for (const selection of selections) {
        const extId = selection?.ext_id
        if (!extId) continue

        const name = mapping[extId]
        if (!name) continue

        const child = owner.children?.find(plugin => plugin.name === name)
          ?? pluginList.value.find(plugin => plugin.name === name)

        if (!child) continue

        activeKeys.add(readPluginValues(child))

        const targetName = child.display_config?.search_sync_target
        const target = owner.children?.find(
          plugin => plugin.name === targetName
        )
        if (target) activeKeys.add(readPluginValues(target))
      }

      return activeKeys
    }

    function cleanupInactiveChildValues(
      values: Record<string, unknown>,
      zone: DisplayZone,
    ): void {
      const childIds = new Set(
        pluginList.value.flatMap(plugin =>
          plugin.children?.map(child => child.id) ?? []
        )
      )

      const parents = pluginList.value.filter(plugin =>
        plugin.display_zone === zone && !childIds.has(plugin.id)
      )

      const mappedKeys = new Set<string>()
      const activeKeys = new Set<string>()

      for (const owner of parents) {
        const mapping = owner.available_plugins as Record<string, string> | undefined
        if (!mapping) continue

        for (const name of Object.values(mapping)) {
          const child = pluginList.value.find(plugin => plugin.name === name)
          if (child) mappedKeys.add(readPluginValues(child))
        }

        for (const key of getActiveChildKeys(owner, values)) {
          activeKeys.add(key)
        }
      }

      for (const key of mappedKeys) {
        if (!activeKeys.has(key)) values[key] = []
      }
    }

    function removeContextMenuType(typeExtId: string): void {
      if (
        !isMulti.value ||
        !props.isAnnotationEditable ||
        isSelectedSpanFormOpen.value
      ) return

      const spanId = spanMenuSelected.value
      if (spanId === undefined) return

      const span = spanArray.value[spanId]
      if (!isSpan(span)) return

      const zone = span.type === 'segment'
        ? DisplayZone.SPAN_MODAL_LEFT_SEGMENT
        : DisplayZone.SPAN_MODAL_LEFT

      const parent = findSpanTypeParent(span, zone)

      if (!parent) return

      const values = _.cloneDeep(
        span.plugins as unknown as Record<string, unknown>
      )
      const parentKey = readPluginValues(parent)
      const assigned = values[parentKey]

      if (!Array.isArray(assigned) || assigned.length < 2) return

      const index = assigned.findIndex(type => type?.ext_id === typeExtId)
      if (index < 0) return

      assigned.splice(index, 1)

      cleanupInactiveChildValues(values, zone)

        span.plugins = values as unknown as typeof span.plugins
        spanArray.value[spanId] = span

        if (assigned.length === 1 && isSpanDetailsOpen(spanId)) {
          toggleSpanDetails(spanId)
        }

        if (span.type === 'segment') {
          applySpanNoColor(span, undefined, { preserveFormState: true })
        } else {
          applySpan(span, undefined, true, { preserveFormState: true })
        }

        emit('update:spansChanged', true)
      }

    function getSpanFilterOptionDetail(option: PluginAutocompleteValueDto) {
      const span = spanOnlyArray.value.find(span =>
          _.some(
              span.plugins?.[mainPluginIndex.value],
              type => _.isEqual(type, option)
          )
      )

      return span
          ? getSpanTypeDetails(span).find(detail =>
              _.isEqual(detail.type, option)
          )
          : undefined
    }

    const expandedSpanIds = ref<Set<number>>(new Set())
    const areAllSpanDetailsExpanded = ref(false)
    const editingCommentKey = ref<string | null>(null)
    const commentDraft = ref('')

    function getCommentEditKey(spanId: number, typeExtId: string): string {
      return `${spanId}-${typeExtId}`
    }

    function isCommentEditing(spanId: number, typeExtId: string): boolean {
      return editingCommentKey.value === getCommentEditKey(spanId, typeExtId)
    }

    function startCommentEditing(
        spanId: number,
        typeExtId: string,
        currentComment = ''
    ): void {
      if (!props.isAnnotationEditable) return
      editingCommentKey.value = getCommentEditKey(spanId, typeExtId)
      commentDraft.value = currentComment
    }

    function cancelCommentEditing(): void {
      editingCommentKey.value = null
      commentDraft.value = ''
    }

    function saveInlineComment(span: Span, typeExtId: string): void {
      if (!props.isAnnotationEditable) return

      const detail = getSpanTypeDetails(span).find(
          detail => detail.type.ext_id === typeExtId
      )

      if (!detail?.commentKey) {
        return
      }

      const spanPlugins =
          span.plugins as unknown as Record<string, unknown>

      span.plugins = {
        ...spanPlugins,
        [detail.commentKey]: commentDraft.value
      } as unknown as typeof span.plugins

      spanArray.value[span.id] = span

      emit('update:spansChanged', true)
      cancelCommentEditing()
    }

    function deleteInlineComment(span: Span, typeExtId: string): void {
      if (!props.isAnnotationEditable) return
      commentDraft.value = ''
      saveInlineComment(span, typeExtId)
    }

    function onAddCommentClick(span: Span): void {
      const details = getSpanTypeDetails(span)

      // Span multi-type : on ouvre les détails pour choisir le type à commenter
      if (details.length > 1) {
        if (!isSpanDetailsOpen(span.id)) {
          toggleSpanDetails(span.id)
        }

        return
      }

      // Span mono-type : on ouvre directement l'éditeur du commentaire
      const typeExtId = details[0]?.type.ext_id

      if (typeExtId) {
        startCommentEditing(span.id, typeExtId)
      }
    }

    const expandableVisibleSpanIds = computed(() =>
        visibleSpanOnlyArray.value
            .filter(span => getSpanTypeDetails(span).length > 1)
            .map(span => span.id)
    )

    const hasExpandableSpans = computed(
        () => expandableVisibleSpanIds.value.length > 0
    )



    function isSpanDetailsOpen(spanId: number): boolean {
      return expandedSpanIds.value.has(spanId)
    }

    function toggleSpanDetails(spanId: number): void {
      const next = new Set(expandedSpanIds.value)

      if (next.has(spanId)) {
        next.delete(spanId)
      } else {
        next.add(spanId)
      }

      expandedSpanIds.value = next
    }

    function toggleAllSpanDetails(): void {
      areAllSpanDetailsExpanded.value = !areAllSpanDetailsExpanded.value

      expandedSpanIds.value = areAllSpanDetailsExpanded.value
          ? new Set(expandableVisibleSpanIds.value)
          : new Set()
    }

    function getSpanCommentCount(span: Span): number {
      const details = getSpanTypeDetails(span)

      return getSpanTypeDetails(span).filter(
          detail => detail.comment.length > 0
      ).length
    }

    function getSpanCommentLabel(span: Span): string {
      const count = getSpanCommentCount(span)

      if (count === 0) {
        return t('comment.addComment')
      }

      return t('comment.commentCount', { count })
    }

    function getMainRowCommentLabel(span: Span): string {
      return getSpanCommentLabel(span)
    }

    function shouldDisplayEditableLabel(span: Span): boolean {
      if (isMulti.value) {
        return false
      }

      if (isForResearch.value) {
        return true
      }

      const editable = getSpanTypeDetails(span)[0]?.colorPluginValue?.editable

      return typeof editable === 'string' && editable.trim().length > 0
    }

    function getSpanDisplayValue(span: Span): string {
      if (!isEvaluatedSpan) {
        return capitalize(
            span?.label ?? extractTextFromSpanNodes(span?.nodes)
        )
      }

      const typeDetails = getSpanTypeDetails(span)

      const comments = typeDetails
          .map(detail => detail.comment)
          .filter(comment => comment.length > 0)

      if (comments.length > 0) {
        return comments.join(' · ')
      }

      return t('comment.noComment')
    }

    expose({showPanel})

    return {
      showPanel,
      spanForm,
      groupArray,
      emit,
      spanArray,
      newFocus,
      groupIsSelected,
      selectedGroup,
      dropSpan,
      previewSpanDrop,
      unpreviewSpanDrop,
      extractTextFromSpanNodes,
      spanOnlyArray,
      handleGroupClick,
      isForResearch,
      createSpanColorPalette,
      getSpanFilterOptionDetail,
      resolveSpanTypeTag,
      mainPluginId,
      isEqual : _.isEqual,
      lodashOrder: _.orderBy,
      findKey :_.findKey,
      pluginList: getPluginList,
      mainPluginIndex,
      handleRemoveGroup,
      groupDeleted,
      spanFilter,
      pluginOptionsList : getAllPluginOptionList,
      mainPluginName,
      groupFilter,
      mainGroupPluginId,
      mainGroupPluginName,
      mainGroupPluginIndex,
      unlinkSpan,
      handleCancelRemoveGroup,
      layout,
      spanNone,
      spanLinkFilter,
      switchGroupLayout,
      groupLayoutSytle,
      createdPluginOptionsList,
      unauthorizedSpanDropped,
      authorizedGroupList,
      groupFilledFilter,
      blocks,
      contextControlPanelMenuOptions,
      spanControlPanelMenu,
      spanMenuSelected,
      spanRole,
      openSpanMenu,
      deleteDialogVisible,
      panelCollapseController,
      spanFormRef,
      openVirtualSpanForm,
      openGroupForm,
      visibleSpanOnlyArray,
      visibleGroupArray,
      sortedVisibleGroupArray,
      onSpanClick,
      openVirtualSpanMenu,
      selectedGroupVirtual,
      mainGroupPluginIndexVirtual,
      focusGroup,
      spanCurrentGroupArray,
      t,
      getGroupLabel,
      showUnverifiedOnly,
      contextMenuModel,
      hasVerifiablePlugin,
      isEvaluatedSpan,
      spanTypesPopover,
      hoveredSpan,
      showSpanTypesPopover,
      hideSpanTypesPopover,
      getSpanTypeDetails,
      getSpanCommentCount,
      getSpanCommentLabel,
      getMainRowCommentLabel,
      shouldDisplayEditableLabel,
      getSpanDisplayValue,
      openReadMenu,
      hasExpandableSpans,
      areAllSpanDetailsExpanded,
      isSpanDetailsOpen,
      toggleSpanDetails,
      isMulti,
      toggleAllSpanDetails,
      commentDraft,
      isCommentEditing,
      startCommentEditing,
      cancelCommentEditing,
      saveInlineComment,
      deleteInlineComment,
      onAddCommentClick,
      onSpanTypeContextMenu,
      onSpanManagementMenuHide,
      hasPanelsBelow,
      availableContexteMenuOptions,
      contextMenuAssignedTypes,
      spanContextMenuOptions,
      removeContextMenuType,
      isSelectedSpanFormOpen,
      visiblePluginTypes
    }
  }
})
