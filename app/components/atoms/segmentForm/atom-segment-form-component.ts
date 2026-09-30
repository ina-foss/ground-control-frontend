import {DisplayZone} from "~/api/generate"
import MoleculePlugins from "~/components/molecules/plugins/MoleculePlugins.vue"
import _ from "lodash"

export default defineComponent({
  name: "AtomSegmentForm",
  emits: ['create:segment'],
  props: {
    zone:{
      type: String  as PropType<DisplayZone>,
      required: false
    },
    plugins: {
      type: Object as PropType<Array<PluginWithIdDto>>,
      required: false
    }
  },
  components:{MoleculePlugins},
  setup(props, {emit,expose} ) {

    const {zone,plugins} = toRefs(props)
    const {t} = useI18n()
    const {$application} = useService()
    const {timestampToUnix} = $application
    const {pluginList} = storeToRefs(usePluginStore())
    const isOpen = ref(false)
    const currentSegment = ref<Segment | null>(null)
    const textSpan = ref(null)
    const showErrorMessage = ref(false)
    const pluginComponent = ref()
    const {pluginValues,affectPluginValues, initPluginValues} = useSpanService()

    let cancelCallback : undefined | (() => void)

    function open(segment : Segment, {cancel} : {cancel?: () => void} ){
      isOpen.value = true
      cancelCallback = cancel
      currentSegment.value = segment
      affectPluginValues(segment.plugins)
    }

    function handleConfirmationButton(){
      showErrorMessage.value = pluginComponent.value.checkPluginValues()
      if(!showErrorMessage.value || Object.values(showErrorMessage.value).every(v=>v) ){
        isOpen.value =false
        emit('create:segment',{...currentSegment.value,plugins:_.cloneDeep(pluginValues)})
      }
    }
    const enterKeydown = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return
      event.preventDefault()
      handleConfirmationButton()
    }
    watch(isOpen, (open) => {
      if (open) {
        window.addEventListener("keydown", enterKeydown)
      } else {
        window.removeEventListener("keydown", enterKeydown)
      }
    })

    function onCancel()  {
      if(cancelCallback) cancelCallback()
      isOpen.value = false
    }

    function onCancel()  {
      if(cancelCallback) cancelCallback()
      isOpen.value = false
    }

    function onClose(){
      showErrorMessage.value = false
      initPluginValues(pluginList.value)
    }

    expose({open})

    return {
      isOpen,
      zone,
      plugins,
      handleConfirmationButton,
      showErrorMessage,
      pluginComponent,
      currentSegment,
      timestampToUnix,
      onClose,
      onCancel,
      t,
      textSpan
    }
  },
})
