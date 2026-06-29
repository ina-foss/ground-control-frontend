<template>
  <div v-if="mode == 'read'" class="flex gap-2 ">
    <mode-wrapper v-tooltip.left="t('annotation.readModeBadge.tooltip')" class=" rounded-2xl py-1 px-3 bg-surface-200 border-2 border-surface-500 ">
      {{ t('annotation.readModeBadge.content') }}
    </mode-wrapper>
    <user-wrapper v-if="email" class=" rounded-2xl py-1 px-3 bg-surface-200 border-2 border-surface-500  ">
        {{ email }}
    </user-wrapper >
  </div>
</template>

<script lang="ts" src="./atom-annotation-mode-badge-component.ts">

</script>
