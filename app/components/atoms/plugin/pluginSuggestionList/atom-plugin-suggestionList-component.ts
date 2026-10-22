import type { PluginWithIdDto } from '~/api/generate'

export default defineComponent({
    name: 'AtomPluginSuggestionList',
    props: {
        pluginValue: {
            type: Object,
        },
        plugin: {type :Object as PropType<PluginWithIdDto>, required: true}
    },
    emits:['update:pluginValue'],
    setup(props, {emit}) {

        const {plugin} = toRefs(props)

        const selectedCategory = computed({
            get: () => {
                const val = props.pluginValue
                if (Array.isArray(val)) return val[0]?.label ?? ""
                return val ?? ""
            },
            set: (newValue) => {
                const val = options.value?.find(o => o.label === newValue)
                emit('update:pluginValue', val ? [val] : [])
            }
        })

        const options = computed(()=>{
            if(plugin.value.config_data)
        {
           return  JSON.parse(plugin.value.config_data.data_source?.replace(/'/g, '"'))
        }
return
    })


        const isSingleOption = computed(() => options.value?.length === 1)

        const isChecked = computed({
            get: () => {
                const val = props.pluginValue
                return Array.isArray(val) ? val.some(item => item != null) : val != null && val !== ''
            },
            set: (checked: boolean) => {
                emit('update:pluginValue', checked ? [options.value[0]] : [])
            }
        })

        /**
          Pre-selects the option whose id/extId matches display_config.default_value
         */
        watch(
            options,
            (opts) => {
                const defaultValue = plugin.value?.display_config?.default_value
                const val = props.pluginValue
                const isEmpty = Array.isArray(val) ? val.every(item => item == null) : val == null || val === ''
                if (defaultValue == null || defaultValue === '' || !opts?.length || !isEmpty) return

                const defaultOption = opts.find(option =>
                    String(option.extId ?? option.ext_id ?? '') === String(defaultValue)
                    || String(option.id ?? '') === String(defaultValue)
                )
                if (defaultOption) emit('update:pluginValue', [defaultOption])
            },
            { immediate: true }
        )

        return {
            plugin,
            selectedCategory,
            options,
            isSingleOption,
            isChecked
        }
    },
})
