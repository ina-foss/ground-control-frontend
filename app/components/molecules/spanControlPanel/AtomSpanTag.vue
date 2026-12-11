<template>
  <div class="expand-type min-w-0 flex items-center  "
       @contextmenu="(getStatusOfVerify) ? openPophoverMenu($event, span) : openSpanMenu($event, span)"
  >
        <span
        :style="{
          backgroundColor : spanBackgroundColor,
          borderColor: spanBorderColor
        }"
      :class="{'hover-span': expandable ,'w-fit':fluid , ' px-2 py-1 max-w-full transition-[max-width,width] duration-300 font-bold rounded border-2 inline-block text-xs/4 h-fit truncate  ' : true}" >
          <span v-if="getStatusOfVerify && !verifiedSpan"
              :style="{
          backgroundColor: '#FCDB00',
          borderColor: 'black',
          border: '1px solid black'
        }"
              class="inline-block w-2 h-2 rounded-full shrink-0"
          />
          {{text || "None"}}
        </span>
  </div>
</template>

<script lang="ts" setup>
  import _ from 'lodash'

const props = defineProps({
  pluginId: {
    type: Number,
    default: 0
  },
  pluginValue: {
    type: Array,
    default: () => []
  },
  text: {
    type: String,
    default: ''
  },
  /**
   * If true, the tag only show the beginning of the string in `text`.
   * Hover the component to see the full text
   **/
  expandable: {
    type: Boolean,
    default: false
  },
    /**
     * If true, compenent takes all the available place
     **/
  fluid: {
      type: Boolean,
      default : false
    },
  verifiedSpan:{
    type: Boolean,
    default : false
  },
  pluginList:{
    type: Array,
    default : () => []
  },
  span:{
  }
})


const {pluginId,pluginValue,text, expandable,fluid,verifiedSpan,pluginList} = toRefs(props)

const {createSpanColorPalette ,tagContextMenuSpan,tagContextMenuEvent,openSpanMenu,spanControlPanelMenu } = useSpanService()

let [spanBorderColor ,spanBackgroundColor] = [createSpanColorPalette(pluginId.value,pluginValue.value,1), createSpanColorPalette(pluginId.value,pluginValue.value)]

watch(()=>pluginValue.value,(newVal,oldVal)=>{
  if(_.isEqual(newVal,oldVal)) return
  [spanBorderColor ,spanBackgroundColor] = [createSpanColorPalette(pluginId.value,newVal,1), createSpanColorPalette(pluginId.value,newVal)]
  },{deep:true})

    const getStatusOfVerify = computed(()=>{
    const mainPlugin=pluginList?.value?.find(x=>x.id==pluginId.value)

    if(mainPlugin?.available_plugins?.length!==0){
      const pluginName=mainPlugin?.available_plugins?.[pluginValue?.value?.[0].ext_id]
      const pluginConfig=pluginList?.value?.find(x=>x.name==pluginName)
      return pluginConfig?.display_config.is_verifiable
    }
    else{
      return mainPlugin.display_config.is_verifiable ?? false
    }
  })

  function openPophoverMenu(event: MouseEvent, span: any) {
    event.preventDefault()
    event.stopPropagation()
    spanControlPanelMenu.value?.hide()
    tagContextMenuEvent.value = event
      tagContextMenuSpan.value = span
  }

</script>

<style scoped >
/*
  Tag animation: when the tag is hovered, it should expand to show the full text.
  The transition should be smooth and take 300ms.
  The width of the tag should be limited to 80px by default, but can expand to max-content on hover.
*/
.hover-span {
  width: max-content;
  min-width: 80px;
  max-width: 80px;
}

.hover-span:hover, .expand-type:hover .hover-span {
  max-width: 100%;
}

/*
  Where intrinsic sizes can be interpolated, animate `width` straight to
  max-content instead. The growth then spans the whole 300ms no matter how
  wide the parent is; the max-width rules above are the fallback.
*/
@supports (interpolate-size: allow-keywords) {
  .hover-span {
    interpolate-size: allow-keywords;
    width: 80px;
    max-width: 100%;
  }

  .hover-span:hover, .expand-type:hover .hover-span {
    width: max-content;
  }
}
</style>

