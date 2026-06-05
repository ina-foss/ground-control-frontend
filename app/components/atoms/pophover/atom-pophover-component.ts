import { Status } from "~/api/generate";
import type { PropType } from "vue";
import { useI18n } from "#imports";
import AtomVerifyToggle from "~/components/atoms/verifyToggle/atom-verify-toggle-component";

export default defineComponent({
  name: 'AtomPophover',
  components: {AtomVerifyToggle},
  emits: ['update:pluginValue', 'edit','remove'],
  props: {
    pluginValue: {
      type: String as PropType<Status.PENDING | Status.VERIFIED>,
      default: Status.PENDING
    },
    span: {
      type: Object as PropType<Span>,
      default: null
    },
    pluginName: {
      type: String,
      default: ''
    },
    isAnnotationEditable: {
      type: Boolean,
      default: false
    },
  },

  setup(props, { emit }) {
    const { pluginValue, pluginName, span,isAnnotationEditable } = toRefs(props)
    const { t } = useI18n()

    const {getPluginList} = storeToRefs(usePluginStore())

    const status = ref<Status.PENDING | Status.VERIFIED>(pluginValue.value)

    watch(pluginValue, (newVal) => {
      status.value = newVal
    })

    watch(status, (newVal) => {
      emit('update:pluginValue', newVal)
    })

    const selectedValue= computed(() =>{
      const nameVerifiablePlugin = getPluginList.value.find(plugin=>plugin.display_config?.is_verifiable)?.data_property
      return Object.entries(span.value.plugins).find(a=> a[0] == nameVerifiablePlugin)[1][0]
    })

    function onEdit() {
      emit('edit', span.value)
    }

    function onRemove() {
      if (status.value !== Status.PENDING) {
        status.value = Status.PENDING
        emit('update:pluginValue', Status.PENDING)
      }
      emit('remove', span.value)
      emit('edit', span.value)
    }

    return {
      pluginValue,
      status,
      selectedValue,
      pluginName,
      onEdit,
      t,
      onRemove,
      isAnnotationEditable
    }
  },
})
