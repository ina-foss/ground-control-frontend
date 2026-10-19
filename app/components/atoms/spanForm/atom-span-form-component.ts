import _, {isEqual} from 'lodash'
import AtomPluginItemslist from "../plugin/pluginItemsList/AtomPluginItemslist.vue";
import {usePluginStore} from '~/stores/plugins'
import {Status, useI18n} from '#imports'
import AtomDialogFilterGroup from "~/components/atoms/dialogFilterGroup/atom-dialog-filter-group-component";
import { cleanText, isPluginValueRequired } from '~/utils/span';
import AtomVerifyToggle from "~/components/atoms/verifyToggle/atom-verify-toggle-component";
import {inject} from "vue";


export default defineNuxtComponent({
  name:'AtomSpanForm',
  methods: {isEqual},
  components: {AtomVerifyToggle, AtomDialogFilterGroup, AtomPluginItemslist},
  emits:['new-group','update:spansChanged'],
  props: {
    segmentModal: {
      type: Boolean,
      default: false
    }
  },
  setup(props,{emit,expose}) {
    const { segmentModal } = props
    const isAnnotationEditable = inject('isAnnotationEditable')
    const currentSpan = ref<AnySpan | undefined>()
    const { t } = useI18n()
    const textSpan=ref()
    const visible = ref()
    const showErrorMessage = ref(false)
    const nodesCount=ref<number>()
    const suppWarning = computed(() =>
      t('spanForm.suppressionWarning')
    )
    const {getPluginList} = storeToRefs(usePluginStore())
    const { selectComponent } = usePluginStore()
    const {readPluginValues,pluginValues,extractTextFromSpanNodes, affectPluginValues, initPluginValues, deleteSpan ,reccursiveSibling ,computeColorByLabel, spanMenuSelected, labelSelected, spanArray, applySpan ,newFocus,isForResearch,deletedNum, mainPluginIndex, applySpanNoColor,mainPlugin } = useSpanService()
    const defaultLabel = ref()
    const pluginComponent = ref()

    /**
     * Whether the span cannot be confirmed without a value on the main plugin.
     * Driven by `display_config.is_required`, see {isPluginValueRequired}
     */
    const isMainPluginRequired = computed(()=>isPluginValueRequired(mainPlugin.value))
    const mainPluginValue = computed(()=> mainPluginIndex.value ? pluginValues[mainPluginIndex.value] : undefined)
    const isMainPluginValueEmpty = computed(()=> !mainPluginValue.value?.length || mainPluginValue.value[0] == null)

    const showContext = computed(()=>nodes.value.length == 0)
    const isGroup = computed(()=>isSpanGroup(currentSpan.value))
    const expandedContext = ref(false)
    const isVirtual = computed(()=>isVirtualSpan(currentSpan.value))
    const selectedGroupValue = ref()
    const mainGroupPluginIndexValue = ref()
    const virtualSpanCategory = ref('')

    const unauthorizedVirtualSpan = ref(false)
    const authorizedTypeList = ref<string[]>([])

    const modalHeader= computed(()=>{
      if(deleteLayout.value) return t('spanForm.deleteHeader')
      if(isVirtual.value) return t('spanForm.virtualSpan.virtualSpanHeader')
      return isGroup.value ? t('spanForm.groupHeader') : t('spanForm.spanHeader')
    })


    const nodes = ref<Nodes[]>([])
    const prevNodes = ref<Nodes[]>([])
    const nextNodes = ref<Nodes[]>([])

    const deleteLayout = ref(false)
    const pluginSelected=ref('');


    function expandContext() {
      expandedContext.value = true
    }

    function shrinkContext() {
      expandedContext.value = false
    }

    function createGroup() {
      const spanId = spanArray.value.length
      const spanGroup = {
        plugins: _.cloneDeep(pluginValues),
        id : spanId,
        label: defaultLabel.value,
        spans: [],
      }
      spanArray.value[spanId]=spanGroup
      defaultLabel.value = null
      emit('new-group',{groupId: spanId})
    }

    function createSpan () {
      if(nodes.value.length > 0){ // real spans
        spanArray.value[currentSpan.value.id] = currentSpan.value
        segmentModal
          ? applySpanNoColor(currentSpan.value, defaultLabel.value)
          : applySpan(currentSpan.value, defaultLabel.value)
      }
    }
    function createSpanVirtuel(){
      const category = virtualSpanCategory.value
      const spanType =pluginValues[mainPluginIndex.value]?.[0]?.label
      const authorizedTypes = category?.authorized_types
      const isAuthorized = !authorizedTypes || authorizedTypes.includes(spanType)

      if (!isAuthorized) {
        authorizedTypeList.value = authorizedTypes
        unauthorizedVirtualSpan.value = true
        throw {}

      }
      //update label with user input
      if(currentSpan.value)
      {
        currentSpan.value.label = defaultLabel.value
        currentSpan.value.plugins = _.cloneDeep(pluginValues)

      }
      const index = selectedGroupValue.value.spans.findIndex(
        s => s.spanId === currentSpan.value.id
      )

      if (index !== -1) {// edit virtual span
        selectedGroupValue.value.spans.splice(index, 1, {
          spanId: currentSpan.value.id,
          role: virtualSpanCategory.value
        })
      } else {//add new
        selectedGroupValue.value.spans.push({
          spanId: currentSpan.value.id,
          role: virtualSpanCategory.value
        })
      }
      virtualSpanCategory.value = false
      defaultLabel.value=null
      spanArray.value[currentSpan.value.id] = currentSpan.value

    }
    const enterKeydown = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return
      event.preventDefault()
      handleConfirmationButton()
    }
    /**
     * Give up the span being edited: an already annotated span is removed, while a span still
     * being created is simply dropped - it only lands in {spanArray} once confirmed.
     */
    function dropCurrentSpan(){
      const span = currentSpan.value
      if (!span || spanArray.value[span.id] === undefined) return
      spanMenuSelected.value = span.id
      deleteSpan(span)
      emit('update:spansChanged', true)
    }

    const pendingVerifiedStatus = ref<Status.PENDING | Status.VERIFIED>(Status.PENDING)
     /**
      * Callback after clicking on the "Confirmed" button
      */
     function handleConfirmationButton (){
       showErrorMessage.value = false

       // When delete modal, don't check for validation
       if (deleteLayout.value) {
         deleteSpan(currentSpan.value)
         close()
         return
       }

       const pluginCheck = pluginComponent.value?.checkPluginValues({check_all: isGroup.value}) ?? {}

       // An optional main plugin left without any value means "no annotation": the span being
       // edited is removed, and a span being created is dropped, without any error displayed.
       // Only relevant when the main plugin is one of the plugins this form displays
       const mainPluginName = mainPlugin.value?.name
       if (!isGroup.value && !isVirtual.value && mainPluginName && mainPluginName in pluginCheck
         && !isMainPluginRequired.value && isMainPluginValueEmpty.value) {
         dropCurrentSpan()
         close()
         return
       }
       //validation for virtual span case (check every plugin in the form with label)
       const missingVirtualValue = isVirtual.value && (!virtualSpanCategory.value || !defaultLabel.value)
       // validation for deletedNum when isForResearch is false (with suppression plugin selected)
       const missingDeletedNum = !isForResearch.value && pluginComponent.value?.pluginSelected !== ''
         && (nodesCount.value > 1 || !deletedNum.value || deletedNum.value === 0)

       // Keep the form open and leave the span untouched when a value is missing
       if (missingVirtualValue || missingDeletedNum || !Object.values(pluginCheck).every(value => value)) {
         showErrorMessage.value = pluginCheck
         return
       }

       pluginComponent.value?.cleanupInactiveChildPluginValues()

       if(currentSpan.value) {
         const hasChanged = !_.isEqual(currentSpan.value.plugins, pluginValues)
         currentSpan.value.plugins = _.cloneDeep(pluginValues)
         const verifiableKey = Object.keys(pluginComponent.value?.verifyStatus ?? {})[0]
         const status = pluginComponent.value?.verifyStatus[verifiableKey]
         if(hasChanged ||status !== undefined)
           currentSpan.value.verified = status === Status.VERIFIED
       }

       if (isGroup.value) {
         createGroup()
       } else if(isVirtual.value){
         createSpanVirtuel()
       }
       else {
         createSpan()
       }
       close()
     }

    /**
      * Open the span form in a Primevue Dialog
      * @param span Object whose parameters will be dispay in the form.
      * @param suppression If true, the form will ask whether or not you want to delete the {span}
      */
    function open(args:{span: Span, suppression?: boolean,  role: {value: string, label:string},selectedGroup?:any,mainGroupPluginIndex?:number} ){
      if (!args || !args.span) return
      const {span, suppression, role,selectedGroup,mainGroupPluginIndex} = args
      currentSpan.value = span
      selectedGroupValue.value=selectedGroup
      mainGroupPluginIndexValue.value=mainGroupPluginIndex
      if(role) virtualSpanCategory.value=role.value
      pluginSelected.value=''
      affectPluginValues(span.plugins)
      showErrorMessage.value = false
      deletedNum.value =  span.deletedItems
      // labelSelected.value = spanArray.value[spanId]?.type ?? []
      nodes.value = span.nodes ?? []
      textSpan.value=extractTextFromSpanNodes(nodes.value)
      defaultLabel.value =  cleanText(span?.label ?? textSpan.value)
      nodesCount.value = nodes.value.length
      if(isSpan(span)){
        prevNodes.value = reccursiveSibling(nodes.value[0], -20 )
        nextNodes.value = reccursiveSibling(nodes.value[nodes.value.length-1], 20 )
      }
      if(suppression) deleteLayout.value = suppression
      pendingVerifiedStatus.value = span.verified ? Status.VERIFIED : Status.PENDING
      visible.value = true
    }
    watch(visible, (isVisible) => {
      if (isVisible) {
        window.addEventListener("keydown", enterKeydown)
      } else {
        window.removeEventListener("keydown", enterKeydown)
      }
    })

    onUnmounted(() => {
      window.removeEventListener("keydown", enterKeydown)
    })

    function close(){
      visible.value = false
    }

    function onClose(){
      showErrorMessage.value = false
      deleteLayout.value = false
      spanMenuSelected.value = undefined
      defaultLabel.value = undefined
      virtualSpanCategory.value = undefined
      initPluginValues(getPluginList.value)
      deletedNum.value = undefined
      nodes.value = []
    }

    expose({
      open,
      isEditingSpan: (spanId: number): boolean =>
        Boolean(visible.value) && currentSpan.value?.id === spanId,
    })

    return {
      handleConfirmationButton,
      computeColorByLabel,
      visible,
      labelSelected,
      nodes,
      prevNodes,
      nextNodes,
      close,
      computeColor,
      showErrorMessage,
      defaultLabel,
      isGroup,
      showContext,
      onClose,
      expandedContext,
      expandContext,
      shrinkContext,
      deleteSpan,
      deleteLayout,
      modalHeader,
      isForResearch,
      deletedNum,
      nodesCount,
      suppWarning,
      selectComponent,
      pluginValues,
      pluginSelected,
      textSpan,
      readPluginValues,
      extractTextFromSpanNodes,
      selectedGroupValue,
      mainGroupPluginIndexValue,
      virtualSpanCategory,
      isVirtual,
      unauthorizedVirtualSpan,
      authorizedTypeList,
      getPluginList,
      pluginComponent,
      t,
      pendingVerifiedStatus,
      currentSpan,
      segmentModal,
      isAnnotationEditable
    }
  },
})
