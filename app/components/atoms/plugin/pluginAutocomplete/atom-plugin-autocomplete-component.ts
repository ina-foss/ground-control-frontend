import { defineComponent, inject  } from 'vue'
import { DisplayZone, Plugin } from "~/api/generate";
import type { PluginWithIdDto } from '~/api/generate'
import type { PropType } from 'vue'
import _ from 'lodash'
import {cleanText} from '~/utils/span'
import {useI18n} from "#i18n";


export default defineComponent({
  name: 'AtomPluginAutocomplete',
  props: {
    topicIndex: { type: Number },
    plugin: { type: Object as PropType<PluginWithIdDto>, required: true },
    pluginItemsConfig: {},
    index: {},
    source: { required: false, default: () => false },
    pluginValue: { type: Array<any> },
    textSpan: { type: String,  default:()=> "" },
    /**
     * Whether or not does the input will show the selectied options as showChips
     */
    showChips: {type:Boolean, default: ()=>true}
  },
  emits: ['update:pluginValue', 'last-selected'],
  setup(props, { emit ,expose}) {
    const value = ref([]);
    const { pluginItemsConfig, plugin, index, source, textSpan, showChips} = toRefs(props)
    const multipleValues = plugin.value.display_config?.multiple_values ?? false
    const pluginValueModel = computed({
      get: () => props.pluginValue ?? [],
      set: newValue =>{
        emit('update:pluginValue', newValue)
      }
    })
    const { t } = useI18n()

    const filteredOptions = ref( pluginItemsConfig.value ?? [])
    const emptyInput = ref([])

    // Depending if we show chips or not,
    // the plugin either use pluginValueModel directly or emptyInput that will be reset to not show chips
    const selectedValue = showChips.value ? pluginValueModel : emptyInput


    // When the emptyInput is updated, emit the change to pluginValue and reset the value
    watch(()=>emptyInput.value,(value)=>{
      if(value.length != 0){
        // check for duplicate
        const emittedValue =  pluginValueModel.value.every(item => !_.isEqual(item,value[0])) ?  [...pluginValueModel.value,...value] : pluginValueModel.value
        emit('update:pluginValue', emittedValue )
        emptyInput.value = []
      }
    },{immediate:true})

    const indexPlugin = index.value;

    // options either use the data (result of API search) or filter the default options list passed as props
    const options = computed(() => {
      let options
      if (data.value?.length >= 0) {
        options = data.value
      }
      else if ((pluginItemsConfig.value) && (Array.isArray(pluginItemsConfig.value))) {
        options = filteredOptions.value
      }
      if (options){
        return options?.map(item => {
          let parsedImage ;
          if(item.image && item.image!=="None"){
            try {
              parsedImage = JSON.parse(item.image.replace(/'/g, '"'));
            } catch {
              parsedImage = item.image;
            }
          }
          else{
            parsedImage = [];
          }

          return {
            ...item,
            plugin_id: plugin.value.id,
            image: parsedImage.length ? parsedImage : '/icons/icons-svg/icons-svg/no-image-placeholder.svg',
          }
        })
      }
      else return []
    });
    const filterString: Ref<string> = ref('');
    const isAnnotationEditable = inject('isAnnotationEditable')
    const pluginName = computed(() => {
      return plugin.value?.display_config?.label || plugin.value.name || "";
    });
    const autoCompleteRef = ref(null);
    const keepDropdownOpen = () => {
      autoCompleteRef.value.overlayVisible = true;
    }

    const showValue = computed(() => {
      return plugin.value.display_zone != DisplayZone.BLOC && plugin.value.display_zone != DisplayZone.SEGMENTATION_TOPIC
    })

    const iconClass = computed(() => {
      return plugin.value?.display_config?.defaultValue
    })
    const inputDomId = computed(() => `autocomplete-input-${plugin.value.id}`)

    function getOwnInputEl(): HTMLInputElement | null {
      return autoCompleteRef.value?.$el?.querySelector('input') ?? null
    }

    watch(pluginValueModel, (newValues, oldValues) => {
      if(newValues?.length == 0){
        const inputEl = getOwnInputEl()
        if (inputEl) inputEl.value = cleanText(textSpan.value)
      }
      emit('last-selected', newValues?.find(v => !oldValues?.includes(v))?.label)
    })

    const throttledSearch = _.throttle(() => {
      executeSearch()
    }, 1000)
    // Function trigger when user type in filter AND
    // when dropdown is pressed
    function handleFilter(event) {
      if(plugin.value.config_data?.type != "plugin_static_data"){
        filterString.value = event.query
        // reserach even if the value didn't change
        throttledSearch()
      }
      // filter the list already in memory
      else filteredOptions.value = pluginItemsConfig.value.filter(item => item.label.toLocaleLowerCase().includes(event.query.toLocaleLowerCase()))
    }

    const { data, status, execute: executeSearch } = useAsyncData(
      `plugin-search-${plugin.value?.id}`,
      async () => await Plugin.searchPluginsPluginsPluginIdSearchGet({
        path:{
          plugin_id: plugin.value?.id,
        },
        query:{
          query: filterString.value || ""
        }
      })
      ,{ immediate: false })

    const showSkeleton = computed(() => {
      return status.value == 'pending'
    })

    // Sort the options array by the ascending position of the filter string in each option's label
    const sortedOptionsByFilter = computed(() => {
      return options.value?.sort((a, b) => a.label.indexOf(filterString.value?.toLowerCase()) - b.label.indexOf(filterString.value?.toLowerCase()))
    })

    const maximumScrollHeight = computed(()=>{
      if(autoCompleteRef.value){
        const autocompletePositionY = autoCompleteRef.value.$el.getBoundingClientRect().y
        const viewportHeight = window.innerHeight
        const maxheight  = Math.max(autocompletePositionY, viewportHeight - autocompletePositionY)
        return Math.min(maxheight, 500)
      }
    })

    async function onDropdownOpen()   {
      if (textSpan.value !== "") {
        filterString.value = cleanText(textSpan.value)
        if (autoCompleteRef.value) {
          (autoCompleteRef.value as any).filterValue = filterString.value;
        }
      }
    }

    function onFocus() {
      handleFilter({ query: filterString.value })
      if (autoCompleteRef.value) {
        autoCompleteRef.value.overlayVisible = true;
      }
    }

    // show or hide the input in the plugin
    function changeInputStyle(pluginValue : Array<any>){
      const input = autoCompleteRef.value?.$el?.querySelector('[data-pc-section="inputchip"]')
      if(!input || !pluginValue  ) return
      if ( !multipleValues && pluginValue.length  ) input.style.display = 'none'
      if ( !multipleValues && !pluginValue.length) input.style.display = 'inline-flex'

    }


    watch(()=>pluginValueModel.value,(value: Array<any>)=>{
      changeInputStyle(value)
    },{deep:true})

    const keydownHandler = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.code === 'Space') {
        e.stopImmediatePropagation();
      }
    };

    onMounted(() => {

      // if (document.getElementById('autocomplete-input') && autoCompleteRef.value) {
      //   const el = (autoCompleteRef.value as any).$el;
      //   document.getElementById('autocomplete-input').value = el?.querySelector('input') || null;
      // }

      const inputEl = getOwnInputEl()
      if(inputEl && textSpan.value){
        inputEl.addEventListener('keydown', keydownHandler, { capture: true })
        if(pluginValueModel.value?.length == 0) inputEl.value = cleanText(textSpan.value)
      }
      changeInputStyle(selectedValue.value)
      if (source.value) {
        if (autoCompleteRef.value) {
          setTimeout(() => {
            autoCompleteRef.value.overlayVisible = true;
          }, 200)
        }
      }
    });
    onBeforeUnmount(() => {
      throttledSearch.cancel()
      const inputEl = getOwnInputEl()
      if (inputEl) {
        inputEl.removeEventListener('keydown', keydownHandler, { capture: true })
      }
    });
    async function setSearchValue(value: string) {
      filterString.value = value
       await executeSearch()
      const matched = options.value?.find(item => item.ext_id === value) ?? options.value?.[0]
      if (matched) {
      const inputEl = autoCompleteRef.value?.$el?.querySelector('input')
      if (inputEl) {
        inputEl.value = null
      }



        pluginValueModel.value = [matched]
      }
    }

    expose({ setSearchValue })
    return {
      value,
      options,
      pluginValueModel,
      pluginName,
      showSkeleton,
      indexPlugin,
      handleFilter,
      isAnnotationEditable,
      keepDropdownOpen,
      sortedOptionsByFilter,
      autoCompleteRef,
      onDropdownOpen,
      onFocus,
      showValue,
      multipleValues,
      maximumScrollHeight,
      iconClass,
      selectedValue,
      testOptions: filteredOptions,
      t,
      inputDomId
    }
  }
})
