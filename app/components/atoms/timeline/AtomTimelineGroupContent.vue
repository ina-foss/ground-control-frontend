<template>
  <div class="flex flex-col">
    <group-label class="px-1 text-lg">{{ label }}</group-label>
    <span v-if="isVerifiable">{{ isVerified ? 'Vérifié' : 'À vérifier' }}</span>
  </div>
</template>

<script setup lang=ts>

defineProps({
  label: {
    type: String,
    required: true
  },
  isVerifiable: {
    type: Boolean,
    default: false
  },
  isVerified: {
    type: Boolean,
    default: true
  }
})



</script>
