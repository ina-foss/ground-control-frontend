<template>
  <div class="overflow-y-auto h-0 min-h-full">
    <UserAdministration />
  </div>
</template>
<script setup lang="ts">
import UserAdministration from "~/components/molecules/admin/permission/user-administration/user-administration.vue"
import adminAccess from "~/middleware/adminAccess";

definePageMeta({
  middleware:[adminAccess],
})
</script>
