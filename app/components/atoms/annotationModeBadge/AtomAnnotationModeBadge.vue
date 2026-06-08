<template>
  <div v-if="$route.query.mode != 'edit'" class="flex gap-2 ">
    <div v-if="$route.query.mode == 'read' " v-tooltip="t('annotation.readModeBadge.tooltip')" class=" rounded-2xl py-1 px-3 bg-surface-200 border-2 border-surface-500 ">
      {{ t('annotation.readModeBadge.content') }}
    </div>
    <div v-if="$route.query.email" class=" rounded-2xl py-1 px-3 bg-surface-200 border-2 border-surface-500  ">
        {{ $route.query.email }}
    </div>
  </div>
</template>

<script lang="ts" src="./atom-annotation-mode-badge-component.ts">

</script>
