import { DisplayZone  } from "~/api/generate"

/**
 * Maps each annotation type to the display zones its plugins can appear in.
 *
 * `DisplayZone` still carries legacy zone names alongside their newer
 * replacements; both are listed below until plugins are migrated off the
 * legacy ones.
 *
 * Old -> new zone naming:
 * - BLOC                    -> SEGMENTATION_TOPIC
 * - SPAN_MODAL_LEFT         -> SPAN_WORD
 * - SPAN_MODAL_LEFT_SEGMENT -> SEGMENT
 * - GROUP_MODAL             -> SPAN_GROUP
 * - SPAN_MODAL_RIGHT        -> unused, à supprimer
 */
export const useAvailableZonesMap = (): Record<string, DisplayZone[]> => {
  return {
    segmentation: [
      DisplayZone.BLOC, // legacy, replaced by SEGMENTATION_TOPIC
      DisplayZone.SEGMENTATION_TOPIC
    ],
    'auto-summary': [
      DisplayZone.BLOC, // legacy, replaced by SEGMENTATION_TOPIC
      DisplayZone.SEGMENTATION_TOPIC
    ],
    span: [
      DisplayZone.SPAN_MODAL_LEFT, // legacy, replaced by SPAN_WORD
      DisplayZone.GROUP_MODAL, // legacy, replaced by SPAN_GROUP
      DisplayZone.SPAN_MODAL_LEFT_SEGMENT, // legacy, replaced by SEGMENT
      DisplayZone.SPAN_WORD,
      DisplayZone.SPAN_GROUP,
      DisplayZone.SEGMENT
    ],
    'video-segmentation': [
      DisplayZone.SPAN_MODAL_LEFT, // legacy, replaced by SPAN_WORD
      DisplayZone.BLOC, // legacy, replaced by SEGMENTATION_TOPIC
      DisplayZone.SPAN_WORD,
      DisplayZone.SEGMENTATION_TOPIC,
      DisplayZone.TIMELINE_GROUP,
      DisplayZone.TIMELINE_SEGMENT,
    ],
  };
};
