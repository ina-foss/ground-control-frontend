/**
 * Pour l'instant le helper ne sert a rien car on peut directement utiliser le type predicate dans la partie du code qui n'attend qu'un type de paramètre
 * @example
 * // in molecule-span-component.ts
 * const settings = getStepSettings() as SpanSettings
 *
 **/

import type { AnnotationType, AutoSummarySettings, SegmentationSettings, SpanSettings, StepDetailDto, TranscriptionSettings, VideoSegmentationSettings } from "~/api/generate"

/**
 * Settings model the API exposes for each annotation type
 */
export type StepSettingsByAnnotationType = {
  [AnnotationType.SEGMENTATION]: SegmentationSettings
  [AnnotationType.TRANSCRIPTION]: TranscriptionSettings
  [AnnotationType.SPAN]: SpanSettings
  [AnnotationType.AUTO_SUMMARY]: AutoSummarySettings
  [AnnotationType.VIDEO_SEGMENTATION]: VideoSegmentationSettings
}

/**
 * Settings of one annotation type, e.g. `StepSettingsOf<'span'>` is `SpanSettings`
 */
export type StepSettingsOf<T extends AnnotationType> = StepSettingsByAnnotationType[T]

/**
 * A step and the untyped settings dict the API sends with it (`StepDto`, `StepDetailDto`)
 */
export type StepWithSettings = {
  annotation_type: AnnotationType
  settings?: StepDetailDto['settings']
}

/**
 * Type predicate typing the settings of a step according to its annotation type
 *
 * @example
 * if (isStepOfType(step, AnnotationType.SPAN)) {
 *   step.settings.mode // SpanMode | undefined
 * }
 */
export function isStepOfType<T extends AnnotationType>(
  step: StepWithSettings | undefined | null,
  annotationType: T
): step is StepWithSettings & { annotation_type: T, settings: StepSettingsOf<T> } {
  return step !== undefined && step !== null &&
    step.annotation_type === annotationType &&
    step.settings !== undefined && step.settings !== null
}

/**
 * Settings dict typed according to the annotation type it belongs to,
 * `undefined` when the step carries none
 *
 * @example
 * const settings = getSettingsOfType(getStepSettings.value, AnnotationType.SPAN)
 * settings?.actions?.includes(SpanAction.ADD)
 */
export function getSettingsOfType<T extends AnnotationType>(
  settings: StepDetailDto['settings'],
  annotationType: T
): StepSettingsOf<T> | undefined {
  return isStepOfType({ annotation_type: annotationType, settings }, annotationType)
    ? settings as StepSettingsOf<T>
    : undefined
}
