<template>
  <draggable
      :model-value="blocks"
      handle=".drag-handle"
      item-key="id"
      animation="200"
      class="max-w-full w-full h-fit"
      @update:model-value="blocks = $event"
  >
    <template #item="{ element }" class="max-w-full w-full h-fit">
      <div :key="element.id" class="max-w-full w-full h-fit">
        <!-- Bloc "span" -->
        <div v-if="element.key === 'span'" class="draggable-section">
          <div class="flex flex-col gap-2">
            <Panel v-model:collapsed="panelCollapseController.spanList" toggleable class="@container/span-header [&_.p-panel-header]:!bg-transparent [&_.p-panel-content]:!p-0"
              :pt="{
                header: {
                  class: '!items-start'
                },
                headerActions: {
                  class: 'shrink-0 relative top-2 -translate-y-1/2'
                }
              }"
            >
              <template #toggleicon={collapsed}>
                <Button :icon="collapsed ? 'pi pi-chevron-down' : 'pi pi-chevron-up'" severity="secondary" rounded text />
              </template>
              <template #header>
                <panel-span-header
                  class="@container/span-header flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-2"
                  >
                  <div class="drag-handle relative top-[-2px] pr-3 leading-none hover:text-hover">:::</div>
                    <b class="text-xl">Spans</b>
                    <button
                      v-if="hasExpandableSpans"
                      type="button"
                      class="shrink-0 whitespace-nowrap text-sm font-semibold text-[#0B7698] hover:underline cursor-pointer"
                      :aria-expanded="areAllSpanDetailsExpanded"
                      @click.stop="toggleAllSpanDetails"
                    >
                      {{
                        areAllSpanDetailsExpanded
                          ? t('spanControlPanel.hideDetails')
                          : t('spanControlPanel.showDetails')
                      }}
                    </button>
                    <span-filter-wrapper
                    class="ml-0 flex min-w-0 max-w-full basis-full shrink-0 flex-wrap
                          items-center gap-x-4 gap-y-2
                          @min-[380px]/span-header:basis-auto
                          @min-[380px]/span-header:ml-auto"
                      >
                      <span-link-filter v-if="isForResearch" class="flex items-center gap-2" @click.stop>
                        <span id="span-link-filter-label">{{ t('spanControlPanel.linkFilter.title') }}</span>
                        <Select
                          v-model="spanLinkFilter"
                          aria-labelledby="span-link-filter-label"
                          :placeholder="t('spanControlPanel.linkFilter.none')"
                          :show-clear="true"
                          option-label="label"
                          :options="spanLinkFilterOptions"
                        />
                      </span-link-filter>
                      <span-filter v-if="mainPluginId && hasVerifiablePlugin" class="flex items-center gap-2 pr-3" @click.stop>
                        {{t('project.statusPlaceholder')}}
                        <Button
                          :class="showUnverifiedOnly ? '' : '!bg-white dark:!bg-surface-900 !border-surface-300 !text-gray-700 dark:!text-surface-200'"
                          :label="showUnverifiedOnly ? t('plugin.status.toBeVerified') : t('plugin.status.all')"
                          severity="primary"
                          :outlined="!showUnverifiedOnly"
                          @click.stop="showUnverifiedOnly = !showUnverifiedOnly"
                        />
                      </span-filter>
                      <span-filter v-if="mainPluginId" class="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 pr-3 max-w-full @min-[380px]/span-header:w-auto" @click.stop>
                        <span id="span-filter-label">{{ capitalize(mainPluginName) }}</span>
                       <MultiSelect
                          v-if="isMulti"
                          v-model="spanFilter"
                          aria-labelledby="span-filter-label"
                          :placeholder="t('spanControlPanel.all')"
                          :options="visiblePluginTypes"
                          option-label="label"
                          data-key="id"
                          :max-selected-labels="2"
                          selected-items-label="{0} types sélectionnés"
                          class="w-full max-w-48 min-w-0 shrink-0 @min-[380px]/span-header:w-40 !border-grey-150"
                          :pt="{
                            header: {
                              class: `gap-2 [&_.p-checkbox]:!me-0 after:content-['Tout_sélectionner'] after:text-sm text-blue-800 font-semibold after:whitespace-nowrap`
                            },
                            checkbox: {
                              box: {
                                class: '!border-2'
                              }
                            }
                          }"
                        >
                          <template #value="{ value, placeholder }">
                            <span
                              v-if="
                                !value?.length ||
                                visiblePluginTypes.every(option =>
                                  value.some(selected => selected.id === option.id)
                                )
                              "
                            >
                              {{ placeholder }}
                            </span>

                            <span v-else-if="value.length <= 2">
                              {{
                                value
                                  .map(item => resolveSpanTypeTag(item.label, item.tag_label))
                                  .join(', ')
                              }}
                            </span>

                            <span v-else>
                              {{ value.length }} types sélectionnés
                            </span>
                          </template>
                          <template #option="{ option }">
                            <div class="flex items-center gap-2 whitespace-nowrap">
                              <span
                                class="inline-block h-4 w-4 shrink-0"
                                :style="{ backgroundColor: getSpanFilterOptionDetail(option)?.color }"
                                aria-hidden="true"
                              />

                              <span>
                                <span class="font-bold">
                                  {{ getSpanFilterOptionDetail(option)?.tagLabel }}
                                </span>
                                - {{ option.label }}
                              </span>
                            </div>
                          </template>
                        </MultiSelect>
                        <Select
                          v-else
                          v-model="spanFilter"
                          aria-labelledby="span-filter-label"
                          class="w-40 max-w-full min-w-0"
                          :placeholder="t('spanControlPanel.all')"
                          :show-clear="true"
                          :options="visiblePluginTypes"
                          option-label="label"
                          empty-message="Tous"
                        />
                      </span-filter>
                    </span-filter-wrapper>
                  </panel-span-header>
                </template>
                <span-wrapper>
                  <AtomScrollArea
                    :style="{
                      height: isMulti ? 'max(333px, calc(100vh - 265px))' : '333px',
                      '--p-scrollpanel-bar-background': 'var(--grey-300)'
                    }"
                    class="overflow-auto"
                >
                  <template
                    v-for="(span, index) in visibleSpanOnlyArray"
                    :key="span.id"
                  >
                  <span-content-wrapper
                    draggable="true"
                    class="flex py-xs pr-xs flex-row items-center gap-1 hover:bg-primary-50 cursor-pointer transition-[background-color,max-width,width] duration-300 expand-type"
                    @dragstart="event=>{
                    event.dataTransfer.setData('span', span.id)
                    event.dataTransfer.setDragImage([...event.target.children][1],10,10)
                  }"
                  @click="onSpanClick(span)"
                  >
                    <span-number
                      class="font-bold self-center px-2">
                      {{index+1}}
                    </span-number>
                      <div class="flex shrink-0 items-center">
                        <span
                          class="shrink-0"
                          @mouseenter="showSpanTypesPopover($event, span)"
                          @mouseleave="hideSpanTypesPopover"
                          @contextmenu.capture="onSpanTypeContextMenu"
                        >
                          <AtomSpanTag
                            :span="span"
                            :plugin-id="getSpanTypeDetails(span)[0]?.colorPluginId ?? 0"
                            :plugin-value="
                              getSpanTypeDetails(span)[0]
                                ? [getSpanTypeDetails(span)[0].colorPluginValue]
                                : []
                            "
                            :text="
                              (isMulti
                                ? getSpanTypeDetails(span)[0]?.tagLabel
                                : getSpanTypeDetails(span)[0]?.typeLabel) || 'Span'
                            "
                            :verifiedSpan="span.verified"
                            :pluginList="pluginList"
                            :expandable="!isMulti"
                            :class="isMulti ? '[&>span]:!text-[10px] [&>span]:!px-xs' : ''"
                          />
                        </span>

                          <button
                            v-if="getSpanTypeDetails(span).length > 1"
                            type="button"
                            draggable="false"
                            class="shrink-0 cursor-pointer inline-flex items-center gap-1 rounded-sm text-[10px] leading-4 text-grey-700 border border-2 border-grey-250 bg-grey-50 px-xs py-[4px]"
                            :aria-expanded="isSpanDetailsOpen(span.id)"
                            @click.stop="toggleSpanDetails(span.id)"
                          >
                            +{{ getSpanTypeDetails(span).length - 1 }}

                            <i
                              :class="[
                                'pi !text-[10px]',
                                isSpanDetailsOpen(span.id)
                                  ? 'pi-chevron-up'
                                  : 'pi-chevron-down'
                              ]"
                            />
                          </button>
                        </div>
                        <span class="text-subtitle truncate flex-1 min-w-0 overflow-hidden ml-xs pr-2">
                          <span
                            v-if="span?.label"
                              v-tooltip.left="{
                              value: extractTextFromSpanNodes(span?.nodes)
                              , showDelay: 300,
                              appendTo: 'body'}"
                            >
                              {{extractTextFromSpanNodes(span?.nodes)}}
                          </span>
                        </span>
                        <span class="self-center w-1/3 shrink-0 min-w-0 overflow-hidden text-xs">
                          <span
                            v-if="shouldDisplayEditableLabel(span)"
                            class="block ml-auto max-w-full truncate pl-2 text-right"
                            @contextmenu="!isAnnotationEditable ? openReadMenu($event, span) : openSpanMenu($event, span)"
                          >
                            {{ span.label }}
                          </span>
                          <!-- Aucun commentaire -->
                          <button
                            v-else-if="
                              isMulti &&
                              !isSpanDetailsOpen(span.id) &&
                              getSpanCommentCount(span) === 0 &&
                              !(
                                getSpanTypeDetails(span).length === 1 &&
                                isCommentEditing(
                                  span.id,
                                  getSpanTypeDetails(span)[0].type.ext_id
                                )
                              )
                            "
                            type="button"
                            class="block max-w-full truncate pl-2 text-left"
                            :class="{ 'cursor-not-allowed': !isAnnotationEditable }"
                            @click.stop="isAnnotationEditable && onAddCommentClick(span)"
                            @contextmenu="!isAnnotationEditable ? openReadMenu($event, span) : openSpanMenu($event, span)"
                          >
                            {{ getMainRowCommentLabel(span) }}
                          </button>

                          <!-- Un ou plusieurs commentaires -->
                          <button
                            v-else-if="
                              isMulti &&
                              !isSpanDetailsOpen(span.id) &&
                              !(
                                getSpanTypeDetails(span).length === 1 &&
                                isCommentEditing(
                                  span.id,
                                  getSpanTypeDetails(span)[0].type.ext_id
                                )
                              )
                            "
                            type="button"
                            class="block max-w-full truncate pl-2 text-left"
                            @click.stop="
                              getSpanTypeDetails(span).length > 1
                                ? toggleSpanDetails(span.id)
                                : startCommentEditing(
                                    span.id,
                                    getSpanTypeDetails(span)[0].type.ext_id,
                                    getSpanTypeDetails(span)[0].comment
                                  )
                            "
                            @contextmenu="!isAnnotationEditable ? openReadMenu($event, span) : openSpanMenu($event, span)"
                          >
                            {{ getMainRowCommentLabel(span) }}
                          </button>
                        </span>
                      </span-content-wrapper>
                      <div
                        v-if="
                          isAnnotationEditable &&
                          getSpanTypeDetails(span).length === 1 &&
                          isCommentEditing(span.id, getSpanTypeDetails(span)[0].type.ext_id)
                        "
                        class="w-full border-t border-grey-200 bg-grey-50 px-4 py-2"
                      >
                        <div class="flex items-start gap-2 w-full">
                          <textarea
                            v-model="commentDraft"
                            rows="2"
                            class="w-full rounded-sm border border-grey-250 bg-surface-color p-2 text-sm focus:!border-blue-800 focus:!outline-none focus:!ring-0"
                            placeholder="Ajouter un commentaire..."
                            aria-label="Ajouter un commentaire"
                          />

                          <button
                            type="button"
                            class="shrink-0 pt-2 text-grey-400 cursor-pointer"
                            @click.stop="
                              deleteInlineComment(
                                span,
                                getSpanTypeDetails(span)[0].type.ext_id
                              )
                            "
                          >
                            <img
                              alt=""
                              aria-hidden="true"
                              class="opacity-50 hover:opacity-100 transition-opacity"
                              style="
                                height: 18px;
                                width: 18px;
                                filter: brightness(0) saturate(100%) invert(48%)
                                  sepia(72%) saturate(4640%) hue-rotate(337deg)
                                  brightness(98%) contrast(91%);
                              "
                              src="/icons/icons-svg/icons-svg/trash-icon.svg"
                            />
                          </button>
                        </div>

                        <div class="mt-2 flex items-center gap-2">
                          <Button
                            label="Enregistrer"
                            size="small"
                            class="!bg-blue-800 !border-blue-800 !py-[4px] !px-xs hover:!bg-blue-600 hover:!border-blue-600"
                            @click.stop="
                              saveInlineComment(
                                span,
                                getSpanTypeDetails(span)[0].type.ext_id
                              )
                            "
                          />

                          <Button
                            label="Annuler"
                            size="small"
                            severity="secondary"
                            text
                            class="!py-[4px] !px-xs"
                            @click.stop="cancelCommentEditing"
                          />
                        </div>
                      </div>
                      <div
                        v-if="isSpanDetailsOpen(span.id)"
                        class="w-full bg-grey-50 px-4 pb-2"
                      >
                      <div class="border border-grey-150"></div>
                        <div
                          v-for="detail in getSpanTypeDetails(span)"
                          :key="detail.type.ext_id"
                          class="flex items-start gap-1 py-2"
                        >

                          <div class="w-12 shrink-0">
                            <span
                              class="inline-block rounded-sm border-2 px-2 py-1 text-[10px] font-bold leading-[normal]"
                              :style="{
                                borderColor: detail.color,
                                backgroundColor: detail.color.replace('1)', '0.18)')
                              }"
                            >
                              {{ detail.tagLabel }}
                            </span>
                          </div>

                          <button
                            v-if="detail.comment && !isCommentEditing(span.id, detail.type.ext_id)"
                            type="button"
                            class="self-center text-sm text-grey-700 text-left"
                            :class="{ 'cursor-not-allowed': !isAnnotationEditable }"
                            @click.stop="isAnnotationEditable && startCommentEditing(span.id, detail.type.ext_id, detail.comment)"
                          >
                            {{ detail.comment }}
                          </button>

                          <button
                            v-else-if="!isCommentEditing(span.id, detail.type.ext_id)"
                            type="button"
                            class="self-center text-left text-sm italic text-grey-400"
                            :class="{ 'cursor-not-allowed': !isAnnotationEditable }"
                            @click.stop="isAnnotationEditable && startCommentEditing(span.id, detail.type.ext_id, detail.comment)"
                          >
                            {{ t('comment.addComment') }}
                          </button>
                          <div
                            v-if="isAnnotationEditable && isCommentEditing(span.id, detail.type.ext_id)"
                            class="w-full"
                          >
                            <div class="flex items-start gap-2 w-full">
                              <textarea
                                v-model="commentDraft"
                                rows="2"
                                class="w-full rounded-sm border border-grey-250 bg-surface-color p-2 text-sm focus:!border-blue-800 focus:!outline-none focus:!ring-0"
                                placeholder="Ajouter un commentaire..."
                            aria-label="Ajouter un commentaire"
                              />

                              <button
                                type="button"
                                class="shrink-0 pt-2 text-grey-400 cursor-pointer"
                                @click.stop="deleteInlineComment(span, detail.type.ext_id)"
                              >
                                <img
                                  alt=""
                                  aria-hidden="true"
                                   class="opacity-50 hover:opacity-100 transition-opacity"
                                  style="
                                    height: 18px;
                                    width: 18px;
                                    filter: brightness(0) saturate(100%) invert(48%)
                                          sepia(72%) saturate(4640%) hue-rotate(337deg)
                                          brightness(98%) contrast(91%);
                                        "
                                  src="/icons/icons-svg/icons-svg/trash-icon.svg"
                                >
                              </button>
                            </div>

                            <div class="mt-2 flex items-center gap-2">
                              <Button
                                label="Enregistrer"
                                size="small"
                                class="!bg-blue-800 !border-blue-800 !py-[4px] !px-xs hover:!bg-blue-600 hover:!border-blue-600"
                                @click.stop="saveInlineComment(span, detail.type.ext_id)"
                              />

                              <Button
                                label="Annuler"
                                size="small"
                                severity="secondary"
                                text
                               class="!py-[4px] !px-xs"
                                @click.stop="cancelCommentEditing"
                              />
                            </div>
                          </div>
                          </div>

                      </div>
                    </template>
                        <AtomSpanPopover v-if="isMulti" ref="spanTypesPopover" />
                        <ContextMenu
                          ref="spanControlPanelMenu"
                          :model="spanContextMenuOptions"
                          @hide="onSpanManagementMenuHide"
                        >
                          <template
                            v-if="contextMenuAssignedTypes.length"
                            #item="{ item, props }"
                          >
                            <div
                              v-if="item.id === 'assigned-types'"
                              class="max-w-72 px-3 py-2"
                              @keydown.enter.stop
                              @keydown.space.stop
                            >
                              <p class="mb-2 text-sm font-semibold">
                                Types assignés
                              </p>

                              <div class="flex flex-wrap gap-2">
                                <span
                                  v-for="detail in contextMenuAssignedTypes"
                                  :key="detail.type.ext_id"
                                  :title="detail.typeLabel"
                                  class="inline-block max-w-full h-fit truncate rounded border-2 px-xs py-1 text-[10px] leading-4 font-bold text-text"
                                  :style="{
                                    backgroundColor: createSpanColorPalette(
                                      detail.colorPluginId,
                                      [detail.colorPluginValue]
                                    ),
                                    borderColor: detail.color
                                  }"
                                >
                                  <span class="inline-flex items-center gap-1">
                                    <span>{{ detail.tagLabel }}</span>
                                    <button
                                      type="button"
                                      class="flex items-center justify-center text-text/50 hover:text-text cursor-pointer !pointer-events-auto disabled:!pointer-events-none"
                                      :disabled="!isAnnotationEditable || isSelectedSpanFormOpen"
                                      :aria-label="`Retirer le type ${detail.typeLabel}`"
                                      @click.stop="removeContextMenuType(detail.type.ext_id)"
                                    >
                                      <i class="pi pi-times !text-[8px] [-webkit-text-stroke:0.5px]" aria-hidden="true" />
                                    </button>
                                  </span>
                                </span>
                              </div>
                            </div>

                            <a v-else v-bind="props.action">
                              <span v-bind="props.label">{{ item.label }}</span>
                            </a>
                          </template>
                        </ContextMenu>
                    </AtomScrollArea>
                  </span-wrapper>

              </Panel>
          </div>
        </div>

        <!-- Bloc "currentGroup" -->
        <div v-if="element.key === 'currentGroup' && isForResearch && mainGroupPluginId" class="draggable-section">
          <div>
            <Panel v-model:collapsed="panelCollapseController.currentGroup" toggleable class="[&_.p-panel-header]:!bg-transparent" >
              <template #toggleicon={collapsed}>
                <Button :icon="collapsed ? 'pi pi-chevron-down' : 'pi pi-chevron-up'" severity="secondary" rounded text />
              </template>
              <template #header>
                <div class="flex items-center w-full h-7">
                  <group-title-wrapper class="flex items-center gap-3">
                    <div class="drag-handle hover:text-hover">:::</div>
                    <b class="text-xl">Groupe Courant</b>
                    <AtomSpanTag
                      v-if="groupIsSelected" class="text-xl justify-content-end ml-auto"
                      :plugin-id="mainGroupPluginId" :plugin-value="selectedGroup?.plugins[mainGroupPluginIndex]"
                      :text="selectedGroup?.plugins[mainGroupPluginIndex]?.[0]?.label" />
                  </group-title-wrapper>
                  <layout-button-wrapper v-if="groupIsSelected" class="flex gap-sm ml-auto">

                      <span-none-content
                          draggable="true"
                          class="flex flex-row items-center gap-1 hover:bg-primary-50 cursor-pointer transition-all duration-300 expand-type"
                          @dragstart="event=>{
                      event.dataTransfer.setData('span', spanNone.id)
                      event.dataTransfer.setDragImage([...event.target.children][1],10,10)
                    }"
                      >
                        <AtomSpanTag
                            :plugin-id="mainPluginId"
                            :plugin-value="spanNone?.plugins?.[mainPluginIndex]"
                            :text="spanNone?.plugins?.[mainPluginIndex]?.map(value=>value?.label).join(', ')"
                            expandable
                        />
                        <span/>
                      </span-none-content>

                    <span
                      :class="['pi pi-th-large text-2xl cursor-pointer pt-1', layout == 'grid' ? 'opacity-100' : 'opacity-50']"
                      @click.stop="switchGroupLayout('grid')"/>
                    <span
                      :class="['pi pi-list text-2xl cursor-pointer pt-1', layout == 'list' ? 'opacity-100' : 'opacity-50']"
                      @click.stop="switchGroupLayout('list')"/>
                    <div class="flex items-center gap-1 cursor-pointer" @click.stop="openVirtualSpanForm">
                      <img
                          src="/icons/icons-svg/icons-svg/virtual-icon.svg"
                          alt="Virtual Icon"
                          class="btn-svg-icon icon-color"
                      />
                        <b>{{t('spanForm.virtualSpan.buttonTitle')}}</b>
                    </div>
                  </layout-button-wrapper>
                </div>
              </template>
              <div
                :class="{ 'grid transition-all duration-300 overflow-hidden': true }"
                :style="{ 'grid-template-rows': groupIsSelected ? '1fr' : '0fr' }">
                <selected-group-content v-show="selectedGroup" :style="{ 'min-height': 0 }">
                  <role-wrapper v-if="selectedGroup?.plugins[mainGroupPluginIndex]?.[0]?.categories?.length" class="grid" :style="`grid-template-columns: ${groupLayoutSytle};`">
                    <div v-for="category in selectedGroup?.plugins[mainGroupPluginIndex]?.[0].categories"
                      :key="category" class="p-2 border-surface-200  text-center min-w-0 flex flex-col gap-3">
                      <div class="flex flex-col gap-3 justify-center relative bg-secondary-color context-wrapper">
                      <role-title-wrapper class="flex justify-center relative  pt-3">
                        <role-span-title class="text-center font-bold">{{ category.label }}</role-span-title>
                      </role-title-wrapper>
                      <AtomScrollArea class="h-[150px] min-w-0">
                        <role-dropzone
                          class="flex flex-col text-start min-h-full w-full gap-[10px] p-[10px]  min-w-0 relative"
                          @drop="dropSpan($event, selectedGroup, category)" @dragover="event => event.preventDefault()"
                          @dragenter="previewSpanDrop" @dragleave="unpreviewSpanDrop">
                          <group-linked-span
                            v-for="span in selectedGroup?.spans.filter(span => isEqual(span.role, category)).sort((a, b) => unixToTimestamp(spanArray[a.spanId]?.tcin) - unixToTimestamp(spanArray[b.spanId]?.tcin))"
                            :key="span?.spanId" class="flex justify-between items-center max-w-full span-tag min-w-0">
                            <AtomSpanTag
                              v-tooltip.top="{
                              value: spanArray[span.spanId]?.label || extractTextFromSpanNodes(spanArray[span.spanId]?.nodes) || spanArray[span.spanId]?.plugins?.[mainPluginIndex]?.map(value=>value.label).join(', ') || 'Aucun'
                              ,
                              showDelay: 300,
                              appendTo: 'body'}"
                              :plugin-id="mainPluginId"
                              :plugin-value="spanArray[span.spanId]?.plugins?.[mainPluginIndex]"
                              :text="spanArray[span.spanId]?.label || extractTextFromSpanNodes(spanArray[span.spanId]?.nodes) || spanArray[span.spanId]?.plugins?.[mainPluginIndex]?.map(value => value.label).join(', ')"
                                         @contextmenu="openVirtualSpanMenu($event, span)"
                                         @click="onSpanClick(spanArray[span.spanId])"/>
                            <span
                              class="pi pi-trash hover:bg-disabled rounded-full p-1"
                              @click="unlinkSpan(span, selectedGroup)" />
                          </group-linked-span>
                        </role-dropzone>
                      </AtomScrollArea>
                    </div>
                    </div>
                  </role-wrapper>
                  <role-error-container v-else class="flex justify-center" >
                    <Message class="w-fit" severity="warn" icon="pi pi-exclamation-triangle">{{t('spanControlPanel.emptyGroupMessage')}}</Message>
                  </role-error-container>
                </selected-group-content>
              </div>
            </Panel>
          </div>
        </div>

        <!-- Bloc "groupsList" -->
        <div v-if="element.key === 'groupsList' && isForResearch && mainGroupPluginId" class="draggable-section">
          <div class="flex flex-col">
              <Panel v-model:collapsed="panelCollapseController.groupList" toggleable class="[&_.p-panel-header]:!bg-transparent"
                :pt="{
                  header: {
                    class: '!items-start'
                  },
                  headerActions: {
                    class: 'shrink-0 relative top-2 -translate-y-1/2'
                  }
                }"

              >
              <template #toggleicon={collapsed}>
                <Button :icon="collapsed ? 'pi pi-chevron-down' : 'pi pi-chevron-up'" severity="secondary" rounded text />
              </template>
                <template #header>
                  <category-header class="flex flex-1 min-w-0 flex-wrap items-center gap-y-2">
                    <div class="drag-handle pr-3 hover:text-hover">:::</div>
                    <b class="text-xl">Liste des groupes</b>
                    <group-filtergroup-filter-wrapper class="flex min-w-0 max-w-full flex-wrap items-center gap-x-xl gap-y-2 pr-3">
                      <group-filled-filter class="flex items-center gap-sm" @click.stop>
                        <span id="group-filled-filter-label">{{ t('spanControlPanel.roleFilter.title') }}</span>
                        <Select
                            v-model="groupFilledFilter"
                            aria-labelledby="group-filled-filter-label"
                            :placeholder="t('spanControlPanel.all')"
                            :show-clear="true"
                            :options="groupFilledFilterOptions"
                            option-label="label"
                        />
                      </group-filled-filter>
                      <group-filter v-if="mainGroupPluginId" class="flex items-center gap-2" @click.stop>
                        <span id="group-filter-label">{{ capitalize(mainGroupPluginName) }}</span>
                        <Select
                            v-model="groupFilter"
                            aria-labelledby="group-filter-label"
                            :placeholder="t('spanControlPanel.all')"
                            :show-clear="true"
                            :options="groupFilterOptions"
                            option-label="label"
                        />
                      </group-filter>
                      <div :disabled="!isAnnotationEditable" class="flex items-center gap-1 cursor-pointer" @click.stop="openGroupForm">
                        <span class="pi pi-plus-circle pr-2" style="font-size: 1.5rem;"/><b>{{t('actions.add')}}</b>
                      </div>
                    </group-filtergroup-filter-wrapper>
                  </category-header>
                </template>
                <div class="flex flex-col gap-3">
                  <group-wrapper
                      v-for="(group,index) in sortedVisibleGroupArray"
                      :key="group.id"
                      :class="{'hover:bg-primary-100 cursor-pointer p-2 rounded-md flex items-center gap-2': true, 'border-2 bg-surface-100 border-title font-semibold': newFocus== group.id}"
                      @click="handleGroupClick(group.id)"
                  >
                    <group-number class="font-bold self-center px-2 h-fit">{{sortedVisibleGroupArray.length - index}}</group-number>
                    <group-label class="grow line-clamp-1">{{ getGroupLabel(group) || t('spanControlPanel.untitledGroupErrorMessage')  }}</group-label>
                    <group-span-count class="text-center rounded-full p-0 text-xl leading-10 h-10 w-10 bg-surface-100 shrink-0">{{ group.spans.length }}</group-span-count>
                      <Button
                        style="height: 32px; width:32px; border-radius: 9999px; padding: 0; margin: auto;"
                          severity="danger"
                          text
                          rounded
                          aria-label="Supprimer le groupe"
                          @click.stop="handleRemoveGroup(group)"
                        >
                        <img
                          alt=""
                          aria-hidden="true"
                          style="
                            height: 18px;
                            width: 18px;
                            filter: brightness(0) saturate(100%) invert(48%)
                                  sepia(72%) saturate(4640%) hue-rotate(337deg)
                                  brightness(98%) contrast(91%);
                                "
                          src="/icons/icons-svg/icons-svg/trash-icon.svg"
                        >
                      </Button>
                    </group-wrapper>

                  <!-- Dialogs ici, inchangés -->
                  <!-- DELETE GROUP DIALOG -->
                  <MoleculeDialogConfirm
                      v-model:visible="deleteDialogVisible"
                      :title="t('spanForm.deleteGroupConfirmTitle')"
                      :message="t('spanForm.deleteGroupConfirmMessage')"
                      :with-exclamation="true"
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
                      @update:visible="(value) => { if (!value) groupDeleted = null }"
                      @cancel="handleCancelRemoveGroup"
                      @confirm="handleRemoveGroup"
                  />

                  <!-- ADD VIRTUAL SPAN DIALOG-->
                  <AtomSpanForm ref="spanFormRef" @new-group="focusGroup($event) & showPanel('currentGroup','groupList') " />
                  <!-- UNAUTHORIZED SPAN DIALOG -->
                  <AtomDialogFilterGroup
                    :visible="!!unauthorizedSpanDropped"
                    :authorized-type-list="authorizedGroupList"
                    @update:visible="(value) => { if (!value) unauthorizedSpanDropped = null }"
                  />
                </div>
              </Panel>
          </div>
        </div>
      </div>
    </template>
  </draggable>
</template>

<script src="./molecule-span-control-panel-component.ts">
</script>

<style scoped >
virtual-span-preview{
  height: 0px;
  display: none
  }

role-title-wrapper:hover virtual-span-preview  {
  height: auto;
  display: block;
  opacity: 50%
}
virtual-span-preview:hover{
 opacity: 100% !important
}

.span-tag:hover span {
  opacity: 100%;
}

.span-tag span {
  opacity: 20%;
}

.draggable-section {
  border-radius: 8px;
  padding: 8px;
  background: white;
  margin-bottom: 12px;
}

.drag-handle {
  cursor: grab;
  font-size: 18px;
  user-select: none;
}
.drag-handle:active {
  cursor: grabbing;
}
</style>

<style >
.p-panel-content-wrapper {
   min-width: 0; /* prevent panel content to overflow */
}
</style>
