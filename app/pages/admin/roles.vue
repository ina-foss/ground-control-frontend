<template>
  <div class="overflow-y-auto h-0 min-h-full">
    <RoleAdministration />
  </div>
</template>
<script setup lang="ts">
import RoleAdministration from "~/components/molecules/admin/permission/role-administration/role-administration.vue"
import adminAccess from "~/middleware/adminAccess";

definePageMeta({
  middleware:[adminAccess],
})
</script>
