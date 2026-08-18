import _, { every } from 'lodash'
import AtomSpanTag from './AtomSpanTag.vue'
import { DisplayZone } from '~/api/generate'
import draggable from 'vuedraggable';
import AtomSpanForm from "~/components/atoms/spanForm/AtomSpanForm.vue";
import {useService} from "~/composables/useService";
import AtomDialogFilterGroup from "~/components/atoms/dialogFilterGroup/atomDialogFilterGroup.vue";
import MoleculeDialogConfirm from "~/components/molecules/moleculeDialogConfirm/molecule-dialog-confirm-component";
import {useI18n} from "#i18n"
import type { Span, SpanType } from '~/types/span';

export default defineComponent({
  name:"MoleculeSpanControlPanel",
  components: {MoleculeDialogConfirm, AtomDialogFilterGroup, AtomSpanForm, AtomSpanTag,draggable},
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
    const { t } = useI18n()

    const { getStepSettings } = storeToRefs(useRefreshStore())

    const { focusGroup, readPluginValues ,mainPluginIndex, extractTextFromSpanNodes, spanForm, spanArray, newFocus,isForResearch , createSpanColorPalette, mainPluginId,createdPluginOptionsList,contextMenuOptions,contextControlPanelMenuOptions,spanControlPanelMenu,spanMenuSelected,spanRole,selectedGroupVirtual,mainGroupPluginIndexVirtual,capitalizeFirstLetter,contextMenuModel, openSpanMenu,openReadMenu,contextMenuReadOptions} = useSpanService()

    const availableContexteMenuOptions = computed(() => {
      return (isAnnotationEditable ? contextMenuOptions.value : contextMenuReadOptions.value)
      .filter((option) => {
            return getStepSettings.value?.actions?.includes(option.permission)
        })

    })


    const { unixToTimestamp } = useService().$application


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
    const spanFilter = ref()
    const groupFilter = ref()
    const spanLinkFilter = ref()
    const spanFormRef = ref<InstanceType<typeof AtomSpanForm> | null>(null)
    const showUnverifiedOnly = ref(false)
    const panelCollapseController = reactive({
      spanList: true,
      currentGroup: true,
      groupList: true,
    })
    watch(
        () => createdPluginOptionsList.value.length,
        (length) => {
          if (length > 0) {
            panelCollapseController.spanList = false
          }
          else{
            panelCollapseController.spanList = true
          }
        },
        { immediate: true}
    )
    const annotationOrder: Record<SpanType, number> = {
      title: 1,
      segment: 2,
      content: 3,
    }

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
    const mainGroupPluginIndex = computed(()=> readPluginValues(pluginList.value.find(p=>p.id == mainGroupPluginId.value)))
    const groupIsSelected = computed(()=> newFocus?.value != null && !spanArray?.value[newFocus?.value]?.tcin)

    const groupLayoutSytle= computed(()=>
        layout.value == 'grid' ? 'repeat(auto-fit,minmax(150px,1fr))' : 'repeat(1fr)'
    )

    const spanOnlyArray = computed(() =>
      spanArray.value
        .filter((span: Span) => span && span.nodes)
        .sort((a: Span, b: Span) => {
          // 1. Primary: segment index
          const aIndex = a.segmentIndex ?? Number.MAX_SAFE_INTEGER;
          const bIndex = b.segmentIndex ?? Number.MAX_SAFE_INTEGER;

          if (aIndex !== bIndex) {
            return aIndex - bIndex;
          }

          // 2. Secondary: annotation type
          const aOrder = a.type ? annotationOrder[a.type] : 999;
          const bOrder = b.type ? annotationOrder[b.type] : 999;

          if (aOrder !== bOrder) {
            return aOrder - bOrder;
          }

          // 3. Tertiary: time
          return unixToTimestamp(a.tcin) - unixToTimestamp(b.tcin);
        })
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
      if (!spanFilter.value) return true;
      return _.some(
        span?.plugins?.[mainPluginIndex.value],
        item => _.isEqual(item, spanFilter.value)
      );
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
      const map = new Map();

      visibleSpanOnlyArray.value.forEach(span => {
        const plugins = span.plugins?.[mainPluginIndex.value] ?? [];

        plugins.forEach(plugin => {
          if (!map.has(plugin.id)) {
            map.set(plugin.id, plugin);
          }
        });
      });

      return [...map.values()];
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

    function getSpanDisplayValue(span: any): string {
      if (!isEvaluatedSpan) {
        return capitalizeFirstLetter(
          span?.label ?? extractTextFromSpanNodes(span?.nodes)
        )
      }

      const plugin = pluginList.value.find(x => x.id === mainPluginId.value)
      const extId = span?.plugins?.[mainPluginIndex.value]?.[0]?.ext_id
      const mappedIndex = plugin?.available_plugins?.[extId]
      const evaluated =
        mappedIndex != null
          ? span?.plugins?.[mappedIndex]
          : null

      if (evaluated?.length) {
        return evaluated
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
      unixToTimestamp,
      isForResearch,
      createSpanColorPalette,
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
      capitalizeFirstLetter,
      spanCurrentGroupArray,
      t,
      getGroupLabel,
      showUnverifiedOnly,
      contextMenuModel,
      hasVerifiablePlugin,
      isEvaluatedSpan,
      getSpanDisplayValue,
      openReadMenu,
      availableContexteMenuOptions,
      visiblePluginTypes
    }
  }
})
