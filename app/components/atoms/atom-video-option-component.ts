import { useOptions } from "~/stores/annotation-options";
import { defineComponent } from "vue";

export default defineComponent({
  name: "AtomVideoOption",
  props: {
    isEvaluatedSpan: {
      type: Boolean,
      default: false,
    },
  },
  setup(props){
    const store = useOptions()
    const {options} =storeToRefs(store)
    const videoOptionPM = usePersistence<typeof options.value>('span-video-option',options.value)
    const { isEvaluatedSpan } = props

    watch(
      () => options.value,
      (newValue) => {
        videoOptionPM.save(newValue)
      },
      { deep: true },
    );

    const previousOptions = videoOptionPM.get()?.items
    if(previousOptions) Object.assign(options.value, previousOptions)

    return{
      options,
      isEvaluatedSpan,
    }

  }

})
