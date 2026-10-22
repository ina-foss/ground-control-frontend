<template>
<div class="flex items-start gap-2 pt-2" :class="{ 'pl-31': !$slots.default }">
  <plugin-title v-if="$slots.default" class="basis-[100px] shrink-0">
    <slot />
  </plugin-title>
  <!-- Single option: radio that can be unchecked (checked = option selected, unchecked = empty) -->
  <div v-if="isSingleOption" class="flex items-center pt-1 cursor-pointer w-fit" @click="isChecked = !isChecked">
    <RadioButton :model-value="isChecked ? 'checked' : null" value="checked" :inputId="`${plugin.name ?? 'option'}-${options[0].id}`" />
    <label class="pl-3 cursor-pointer">{{ options[0].label }}</label>
  </div>
  <div v-else class="grid flex-1 grid-cols-5 gap-x-4 gap-y-1 pt-1">
    <div v-for="option in options" :key="option.id" class="flex items-center">
      <RadioButton v-model="selectedCategory" :inputId="`${plugin.name ?? 'option'}-${option.id}`" name="dynamic" :value="option.label" />
      <label class="pl-3" :for="`${plugin.name ?? 'option'}-${option.id}`">{{ option.label }}</label>
    </div>
  </div>
</div>
</template>

<script src="./atom-plugin-suggestionList-component.ts">
</script>
<style scoped>
:deep(.p-radiobutton-checked > .p-radiobutton-box) {
  background-color: var(--p-primary-500) !important;
  border-color: var(--p-primary-500) !important;
}

:deep(.p-radiobutton-checked > .p-radiobutton-box > .p-radiobutton-icon) {
  background-color: #fff !important;
  width: 7px;
  height: 7px;
}
</style>
