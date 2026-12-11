<template>
  <div class=" grid grid-cols-[100px_auto] gap-4 gap-y-2 items-center" >

      <div class="col-span-2">

        <TransitionGroup name="intervenant" tag="div" class="flex flex-col gap-4">
          <div
              v-for="(intervenant, index) in intervenants"
              :key="intervenant._id"
              class="intervenant-row"
          >
            <plugin-title v-if="$slots.default" class="basis-[90px] shrink-0 pb-2">
              <slot  />
            </plugin-title>
            <p> {{ index + 1 }}</p>

            <InputText
                v-model="intervenant.nom"
                :placeholder="t('plugin.fields.personName')"
                @blur="updateIntervenant(intervenant._id)"
            />

            <Select
                :class="{'basis-[calc(100%-400px)]': $slots.default}"
                v-model="intervenant.role"
                :options="roles"
                option-label="label"
                option-value="id"
                :placeholder="t('spanForm.virtualSpan.role')"
                :aria-label="t('spanForm.virtualSpan.role')"
                @update:model-value="updateIntervenant(intervenant._id)"
            />

            <div class="action-cell">

              <Button
                  v-if="index === intervenants.length - 1"
                  icon="pi pi-plus"
                  rounded
                  class="btn-add"
                  @click="intervenants.push(createIntervenant())"
              />

              <Button
                  v-else
                  icon="pi pi-minus"
                  rounded
                  severity="secondary"
                  class="btn-remove"
                  @click="removeIntervenant(intervenant._id)"
              />
            </div>

          </div>

        </TransitionGroup>
      </div>

    </div>
</template>

<script src="./atom-plugin-entityListInput-component.ts">
</script>

<style scoped>

.intervenant-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.intervenant-row :deep(.p-select) {
  width: 150px;
}
.btn-remove {
  width: 2rem !important;
  height: 2rem !important;
  flex-shrink: 0;
}

.btn-add {
  margin-left: auto;
  flex-shrink: 0;
  width: 2rem !important;
  height: 2rem !important;
}
:deep(.p-select:focus) {
  box-shadow: none !important;
  border-color: #ccc !important;
}
.action-cell {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
}

</style>
