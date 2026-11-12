<template>
  <plugin-wrapper class="flex flex-col gap-0  ">
    <main-plugins-wrapper class="flex flex-col gap-0" v-if="pluginListRead && Object.keys(pluginListRead).length !== 0">
      <plugin-iterator v-for="(plugin, index) in pluginListRead" :key="readPluginValues(plugin)" class="flex flex-col gap-3 ">
        <div class="">
          <component :is="selectComponent(plugin).component" v-bind="selectComponent(plugin).props"
            v-model:plugin-value="pluginValues[readPluginValues(plugin)]" :ref="el => setComponentRef(plugin.name, el)"
            :index="index" :textSpan="textSpan" @update:plugin-value="pluginChangeValue(plugin, $event)"
            :error="showErrorMessage?.[plugin.name]">
            <p
              :class="{ 'pt-2 text-right ': true, 'text-error': showErrorMessage && !showErrorMessage?.[plugin.name] }">
              {{ plugin?.display_config?.label || capitalize(plugin?.name) }}
            </p>
          </component>
        </div>
        <template v-for="group in selectedTypeChildPluginMap[readPluginValues(plugin)] ?? []" :key="group.type.ext_id">
          <div
            :ref="el => setTypeGroupRef(group.type.ext_id, el)"
            class="flex flex-col gap-3 pt-md"
          >
            <p v-if="isMulti" class="flex items-center gap-2">
              <span
                class="inline-block size-3 shrink-0"
                :style="{
                  backgroundColor: createSpanColorPalette(plugin.id, [group.type], 1)
                }"
              />
              <span class="font-semibold">{{ group.tagLabel }}</span>
              <span v-if="group.tagLabel">-</span>
              {{ group.type.label }}
            </p>

            <div v-for="(child, childIndex) in group.children"
            :key="child.id"
            class="bg-grey-50 rounded-md py-md [&_input]:!border-grey-150 [&_input::placeholder]:!text-grey-400"
            >
              <component :is="selectComponent(child).component" v-bind="selectComponent(child).props"
                v-model:plugin-value="pluginValues[readPluginValues(child)]"
                :ref="el => setComponentRef(child.name, el)" :index="childIndex" :textSpan="textSpan">
                <p class="text-right">
                  {{ child?.display_config?.label || capitalize(child?.name) }}
                </p>
              </component>
            </div>
          </div>
        </template>
        <div v-if="isForResearch" class="grid grid-cols-[100px_auto] gap-3 gap-y-5 pt-2">
          <p :class="{ 'pt-2 text-right ': true, 'text-error': (!defaultLabel) && showErrorMessage }">
            {{ t('spanForm.correctedTerm') }}
          </p>
          <InputText :disabled="!isAnnotationEditable" v-model="defaultLabel"
            :placeholder="t('spanForm.correctedTermPlaceholder')" class="w-[calc(100%-110px)] " />
          </div>

        <div v-if="showLabelInput && !isForResearch && pluginValues && Object.keys(pluginValues).length !== 0"
          class="grid grid-cols-[100px_auto] gap-3 gap-y-5 pt-2">
          <p class="pt-2 text-right">
            {{ labelTitle }}
          </p>

          <InputText v-model="defaultLabel" :placeholder="labelTitle" class="w-[calc(100%-110px)]"
            :disabled="!isAnnotationEditable" />

        </div>
        <template v-for="(child) in childPluginMap[readPluginValues(plugin)]" :key="readPluginValues(child)">
          <atomVerifyToggle v-if="child?.display_config?.is_verifiable"
            v-model:plugin-value="verifyStatus[readPluginValues(child)]" :pendingVerifiedStatus="pendingVerifiedStatus"
            :is-annotation-editable="isAnnotationEditable" />
        </template>
        <Divider class="!w-[calc(100%-70px)]" v-if="index !== Object.keys(pluginListRead).length - 1"></Divider>
      </plugin-iterator>
    </main-plugins-wrapper>
    <!--if 0 plugin -->
    <div v-else class="grid grid-cols-[100px_auto] gap-3 gap-y-5">
      <b class="pt-2 text-right">
        Label
      </b>

      <InputText v-model="defaultLabel" placeholder="Label" class="w-[calc(100%-110px)]" />

    </div>

  </plugin-wrapper>
</template>

<script src="./molecule-plugin-component.ts" lang="ts"></script>
