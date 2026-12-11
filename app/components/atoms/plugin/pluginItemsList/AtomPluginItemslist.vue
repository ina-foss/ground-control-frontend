<template>
  <div v-if="!groupButtonLayout" class=" grid grid-cols-[100px_auto] gap-3 gap-y-5 " >
    <slot />
    <div class="flex flex-wrap gap-4">
      <div class=" flex flex-wrap gap-3 " > 
        <ToggleButton
            v-for="option in visibleOptions"
            :key="option.label"
            v-tooltip="option.tooltip && option.tooltip !== '' ? option.tooltip : null"
            :model-value="isOptionSelected(option)"
            class="h-[33px] rounded-[6px] "
            :class="{
            'selected': isOptionSelected(option),
            'read-only': !isAnnotationEditable
          }"
            :outlined="!isOptionSelected(option)"
            :label="option.label"
            :on-label="option.label"
            :off-label="option.label"
            @click="toggleOption(option)"
        />
      </div>
      <Select
          v-if="dropdownOptions.length"
          :model-value="isMulti ? null : pluginValueModel"
          :aria-label="`Choisir un autre ${plugin.name}`"
          @update:model-value="handleDropdownSelection"
          :options="dropdownOptions"
          :placeholder="`Choisir un autre ${plugin.name} `"
          class="w-[215px]"
          filter
          option-label="label"
          show-clear
      />
    </div>
  </div>
  <div v-else  class="flex flex-col gap-4 " >
    <div>
      <b :class="{'text-error': error == false}" >{{t('spanForm.selectSpanType')}}</b>
    </div>
    <div class="flex flex-row gap-4 items-stretch">
      <group-wrapper v-for="(group,name) in groupByOptions" :key="group" class="flex flex-col gap-5 p-lg bg-grey-50 rounded-lg "
                     :class="Object.keys(groupByOptions).length <= 2 ? 'flex-1' : 'flex-1 max-w-[33%]'" >
        <group-name class="flex justify-between items-center">
          <p>{{name ?? plugin.display_config.label }}</p>
          <span v-if="isCountVisible" class="bg-grey-100 rounded-full p-3 text-sm/2">{{ group.length }}</span>
        </group-name>
        <group-options-wrapper class="flex flex-col gap-3" >
          <ToggleButton
              v-for="option in group"
              :key="option.label"
              :model-value="isOptionSelected(option)"
              class="h-[33px] w-fit whitespace-nowrap rounded-[6px] !justify-start !border-grey-150"
              :class="{
                'selected': isOptionSelected(option),
                'read-only': !isAnnotationEditable,
                'selected !border-primary': isOptionSelected(option),
                'read-only': !isAnnotationEditable
              }"
              :outlined="!isOptionSelected(option)"
              v-tooltip="option.tooltip"
              :label="customizedLabel(option)"
              :on-label="customizedLabel(option)"
              :off-label="customizedLabel(option)"
             @click="toggleOption(option)"
            >
            <template #icon="{ value, class: iconClass }">
              <template v-if="isMulti">
                <i
                  v-if="value"
                  :class="[iconClass, 'pi pi-check-square !text-white']"
                />
                <span
                  v-else
                  :class="[
                    iconClass,
                    'inline-block size-[14px] shrink-0 rounded-[2px] border-2 border-current !border-grey-900'
                  ]"
                />
              </template>
            </template>
          </ToggleButton>
        </group-options-wrapper>
      </group-wrapper>
    </div>
  </div>
</template>

<script src="./atom-plugin-itemsList-component.ts">
</script>
<style>
.p-togglebutton.selected:hover {
  background-color: #0C7DA2 !important;
  border-color: #0C7DA2 !important;
  color: white !important;
  transition: background-color 0.2s ease-in-out;
}
.read-only {
  pointer-events: none;
  cursor: default;
}
</style>
