<template>
  <!-- Action Buttons -->
  <div
    v-if="isAnnotationEditable"
    class="right-12 mr-4 absolute flex items-center top-[0px] h-[56px] z-[5]"
  >
    <Button
      v-if="allow_skip"
      class="mr-4 text-xs"
      :label="t('actions.abandon')"
      variant="text"
      icon="pi pi-ban"
      @click.stop="abondanDialog = true"
    />
    <Button
      class="mr-4"
      outlined
      :label="t('actions.save')"
      @click="handleSubmit({})"
    />
    <Button
      class="button-overwrite"
      :label="t('actions.finish')"
      @click.stop="finishDialog = true"
    />
  </div>
  <div v-if="!allFetched" class="grid grid-cols-10 min-h-full">
    <div :class="['h-full pl-5 gap-3', panelSize]">
      <Skeleton
        class="aspect-video !rounded-t-lg !rounded-b-none"
        :pt="{ root: { style: 'height: auto' } }"
      />
      <Skeleton class="m-3" height="3rem" width="70%" />
      <Skeleton height="500px" />
    </div>
    <div class="col-span-5 flex justify-center gap-5 p-4">
      <Skeleton height="100%" width="28px" />
      <div class="flex min-h-full flex-col gap-5 overflow-auto">
        <Skeleton
          v-for="(h, i) in [90, 100, 70, 150, 75, 90, 100, 70, 75]"
          :key="i"
          :height="`${h}px`"
          width="700px"
        />
      </div>
    </div>
    <div class="col-span-3 h-full w-full">
      <div class="w-[300px] flex flex-col gap-3">
        <Skeleton v-for="n in 3" :key="n" height="50px" />
        <Skeleton height="110px" />
      </div>
    </div>
  </div>
  <div v-else class="h-full">
    <div class="absolute right-10 top-[56px] h-[49px] z-[5] flex items-center gap-6">
      <div v-if="annotationsOut[annotationInfo?.index]?.updated_at" class="flex items-center text-[#0C0052] text-sm leading-none whitespace-nowrap">
        <span>
          {{ t('annotation.lastUpdated')}}
        </span>

        <span class="ml-2">
          {{ (() => {
            const d = new Date(annotationsOut[annotationInfo?.index]?.updated_at + "Z");
            return `${d.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris" })} - ${d.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}`;
          })() }}
        </span>
      </div>
      <AtomSearch
        v-if="annotation_type !== 'video-segmentation' || annotationComponent.transcription"
        class="flex items-center"
        :list="listRefs"
        @find-element="handleFocusElement"
        @unselect="handleSelection"
      />
    </div>
      <div
          v-if="hasSpansToVerify && !isEvaluatedSpan && annotation_type === 'span'"
          class="absolute left-1/2 -translate-x-1/2 z-[5] flex items-center gap-2 text-sm font-medium"
          style="top: 82px;"
      >
        <div class="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-surface-900 text-sm font-semibold">
        <span>{{ t('project.statusPlaceholder') }}</span>

      <span
          class="inline-block w-2.5 h-2.5 rounded-full shrink-0 ml-3"
          style="background-color: #FCDB00; border: 1px solid black;"
      />
          <span class="text-sm font-normal">{{ t('plugin.status.toBeVerified') }}</span>
        </div>
      </div>
    <div v-if="annotation_type == 'video-segmentation'" class="h-full ">
      <Splitter class="h-full" layout="vertical" state-storage='local' state-key="ground-control-video-segmentation-bottom-ratio" @resize="triggerResize">
          <SplitterPanel class="flex items-center justify-center">
              <Splitter layout="horizontal" class="h-full" state-storage='local' state-key="ground-control-video-segmentation-top-ratio" @resize="triggerResize">
                  <SplitterPanel class="flex items-center justify-center " :min-size="30">
                  <MoleculeAnnotationLeftPanel
                    ref="moleculeAnnotationLeftPanelRef"
                    class="grow"
                    fit-player
                    :video-src="videoSrc"
                    :media_type="media_type"
                    :media_params="data.media?.player_parameters"
                    :locals="pureTranscriptions"
                    @scroll-to-segment="handleVideoTimelineClick"
                  />
                </SplitterPanel>
                  <SplitterPanel v-if="annotationComponent.transcription" class="flex items-center justify-center bg-secondary" :min-size="30">
                    <component
                      :is="annotationComponent.transcription.component"
                      ref="moleculeAnnotationRef"
                      v-bind="annotationComponent.transcription.props"
                      :state="annotationsOut[annotationInfo?.index]?.annotation_status"
                      v-on="annotationComponent.transcription.events"
                    />
                  </SplitterPanel>
            </Splitter>
          </SplitterPanel>
          <SplitterPanel class="flex items-center justify-center" :min-size="15">
              <component
                :is="annotationComponent.video.component"
                v-bind="annotationComponent.video.props"
                :state="annotationsOut[annotationInfo?.index]?.annotation_status"
                v-on="annotationComponent.video.events"
              />
        </SplitterPanel>
      </Splitter>
    </div>
    <div v-else-if="annotation_type == 'span'" class="h-full w-full">
      <Splitter class="h-full" state-storage='local' state-key="ground-control-span-h" @resize="triggerResize">
        <SplitterPanel class="flex h-full items-center justify-center bg-secondary" :size="20" :min-size="20">
          <Splitter
            v-if="isEvaluatedSpan"
            layout="vertical"
            state-storage="local"
            state-key="ground-control-span-v"
            style="height: calc(90vh - 50px);"
            @resize="triggerResize"
            class="bg-secondary"
          >
            <SplitterPanel class="flex bg-secondary min-h-0" :size="30" :minSize="0">
              <MoleculeAnnotationLeftPanel
                ref="moleculeAnnotationLeftPanelRef"
                class="h-full w-full"
                :video-src="videoSrc"
                :media_type="media_type"
                :media_params="data.media?.player_parameters"
                :locals="pureTranscriptions"
                @scroll-to-segment="handleVideoTimelineClick"
              ><MoleculeTabs ref="tabsRef" v-bind="tabsProps" /></MoleculeAnnotationLeftPanel>
            </SplitterPanel>
            <SplitterPanel class=" min-h-0" :size="70">
              <div
                ref="transcriptionContainer"
                class="overflow-auto h-full min-h-0 bg-secondary"
              />
            </SplitterPanel>
          </Splitter>
            <MoleculeAnnotationLeftPanel
                v-else
                ref="moleculeAnnotationLeftPanelRef"
                class="h-full w-full"
                :video-src="videoSrc"
                :media_type="media_type"
                :media_params="data.media?.player_parameters"
                :locals="pureTranscriptions"
                @scroll-to-segment="handleVideoTimelineClick"
              ><MoleculeTabs ref="tabsRef" v-bind="tabsProps" />
            </MoleculeAnnotationLeftPanel>
        </SplitterPanel>
        <SplitterPanel class="flex items-center justify-center" :size="80" :min-size="50">
        <Suspense>
          <component
            :is="annotationComponent.component"
            ref="moleculeAnnotationRef"
            v-bind="annotationComponent.props"
            :state="annotationsOut[annotationInfo?.index]?.annotation_status"
            v-on="annotationComponent.events"
          />

          <template #fallback>
            <SpanSkeleton />
          </template>
        </Suspense>
        </SplitterPanel>
      </Splitter>
    </div>
    <div v-else class="xs:grid xs:grid-cols-10 flex h-full flex-col gap-5">
      <MoleculeAnnotationLeftPanel
        ref="moleculeAnnotationLeftPanelRef"
        :class="layout.left"
        :panel-size="panelSize"
        :video-src="videoSrc"
        :media_params="data.media?.player_parameters"
        :locals="pureTranscriptions"
        @scroll-to-segment="handleVideoTimelineClick"
      >
        <MoleculeTabs ref="tabsRef" v-bind="tabsProps" />
      </MoleculeAnnotationLeftPanel>
      <div :class="[layout.center, 'h-full min-h-0 flex']">
        <Suspense>
          <component
            :is="annotationComponent.component"
            ref="moleculeAnnotationRef"
            v-bind="annotationComponent.props"
            :state="annotationsOut[annotationInfo?.index]?.annotation_status"
            v-on="annotationComponent.events"
          />

          <template #fallback>
            <SpanSkeleton />
          </template>
        </Suspense>
      </div>
    </div>
  </div>
  <MoleculeDialogConfirm
    v-model:visible="abondanDialog"
    :title="t('annotation.dialogs.abandon.title')"
    :style="{ width: '40srem' }"
    :with-exclamation="true"
    :message="t('annotation.dialogs.abandon.message')"
    :cancel-button="{
      label: t('actions.cancel'),
      icon: 'pi pi-times',
      severity: 'primary',
      outlined: true,
    }"
    :confirm-button="{
      label: t('actions.confirm'),
      icon: 'pi pi-check',
      severity: 'primary',
    }"
    @confirm="handleSkip({})"
  >
    <template #description>
      {{ $t("annotation.dialogs.abandon.description_part1") }}
      <strong>
        {{ $t("annotation.dialogs.abandon.description_status") }}
      </strong>
      {{ $t("annotation.dialogs.abandon.description_part2") }}
      <u>
        {{ $t("annotation.dialogs.abandon.description_role") }}
      </u>
    </template>
  </MoleculeDialogConfirm>
  <MoleculeDialogConfirm
    v-model:visible="finishDialog"
    :title="t('annotation.dialogs.finish.title')"
    :style="{ width: '40rem' }"
    :with-exclamation="true"
    :message="t('annotation.dialogs.finish.message')"
    :cancel-button="{
      label: t('actions.cancel'),
      icon: 'pi pi-times',
      severity: 'primary',
      outlined: true,
    }"
    :confirm-button="{
      label: t('annotation.dialogs.finish.confirm_label'),
      icon: 'pi pi-check',
      severity: 'primary',
    }"
    @confirm="handleFinish"
  >
    <template #description>
      <div v-if="spansToVerifyCount > 0" class="mb-4">
        {{t('annotation.dialogs.finish.spans_to_verify_before')}}<strong>{{ t('annotation.dialogs.finish.spans_to_verify_count', spansToVerifyCount) }}</strong>{{t('annotation.dialogs.finish.spans_to_verify_after')}}
      </div>
      <strong>{{ t('annotation.dialogs.finish.description_part2') }}</strong>{{ t('annotation.dialogs.finish.description_part3') }}
    </template>
  </MoleculeDialogConfirm>

  <OverlayPanel ref="tagOverlayPanel">
    <AtomPophover
      v-if="spanService.tagContextMenuSpan.value"
      :plugin-value="spanService.tagContextMenuSpan.value?.verified ? Status.VERIFIED : Status.PENDING"
      :span="spanService.tagContextMenuSpan.value"
      :plugin-name="tagPluginName"
      :is-annotation-editable="isAnnotationEditable"
      @update:plugin-value="onStatusUpdate"
      @remove="onRemoveFromPophover"
      @edit="onEditFromPophover"
    />
  </OverlayPanel>
</template>

<script src="./organism-annotation-component.ts"></script>

<style>
.button-overwrite:hover {
  background-color: #0c7da2 !important;
  border-color: #0c7da2 !important;
}

.p-tooltip,
.p-tooltip .p-tooltip-text {
  padding: 6px 8px !important;
}

.p-tooltip-right .p-tooltip-arrow,
.p-tooltip-left .p-tooltip-arrow {
  padding: 0 2.5px !important;
}

.p-tooltip-top .p-tooltip-arrow {
  padding: 1.5px 0 !important;
}

.context-wrapper {
  position: relative;
  padding: 1rem;
  border-radius: 0.5rem;
  overflow: hidden;
}

.context-wrapper::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  background:
    /* Haut */
      repeating-linear-gradient(to right, #b0b0b0 0 6px, transparent 6px 12px) top/100% 1.5px no-repeat,
        /* Bas */
      repeating-linear-gradient(to right, #b0b0b0 0 6px, transparent 6px 12px) bottom/100% 1.5px no-repeat,
        /* Gauche */
      repeating-linear-gradient(to bottom, #b0b0b0 0 6px, transparent 6px 12px) left/1.5px 100% no-repeat,
        /* Droite */
      repeating-linear-gradient(to bottom, #b0b0b0 0 6px, transparent 6px 12px) right/1.5px 100% no-repeat;

}

.p-splitter-vertical > .p-splitter-gutter {
  height: 14px;
  width: 100%;
}
.p-splitter-horizontal > .p-splitter-gutter {
  width: 14px;
  height: 100%;
}

.transcription-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: calc(100% - 50px);
}
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
