<template>
  <div v-if="mode == 'read'" class="flex gap-2 ">
    <mode-wrapper v-tooltip.left="t('annotation.readModeBadge.tooltip')" class="inline-flex items-center gap-2 rounded-2xl h-8 px-sm bg-blue-900/7 text-blue-900">
      <img
        src="/icons/icons-svg/icons-svg/eye.svg"
        alt=""
        aria-hidden="true"
        class="h-[18px] w-[18px] shrink-0"
        style="filter: brightness(0) saturate(100%) invert(73%) sepia(83%) saturate(4489%) hue-rotate(155deg) brightness(53%) contrast(116%);"

      >
     <span>{{ t('annotation.readModeBadge.content') }}</span>
    </mode-wrapper>
    <user-wrapper v-if="email" class="inline-flex items-center rounded-2xl h-8 px-sm bg-grey-50 text-subtitle whitespace-nowrap">
        {{ email }}
    </user-wrapper >
  </div>
</template>

<script lang="ts" src="./atom-annotation-mode-badge-component.ts">

</script>
