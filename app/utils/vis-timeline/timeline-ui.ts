/**
 * View models for the timeline side UI (legend, selected segment panel).
 * Pure functions: no vis-timeline nor player dependency, so they are unit-tested on their own.
 */

import { toMs } from './video';

/** Segment colour when the plugin does not set one (matches the `.vis-item` default). */
export const DEFAULT_SEGMENT_COLOR = 'var(--primary-color)';

export type LegendEntry = {
  id: string,
  label: string,
  color: string,
}

export type SegmentDetails = {
  annotable: boolean;
  id: string,
  title: string,
  /** Row (vis-timeline group) the segment belongs to */
  row: string | HTMLDivElement,
  /** Plugin the row comes from, shown as a badge */
  category: string,
  summary: string | null,
  color: string,
  startMs: number,
  endMs: number,
  durationMs: number,
  is_verified: boolean
}

/**
 * @brief Read the background colour out of an inline CSS declaration
 * (`display_config.style`), e.g. `"background-color: red; color: white"` -> `"red"`.
 */
export function extractBackgroundColor(style?: string | null): string | undefined {
  const match = style?.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
  return match?.[1]?.trim() || undefined;
}

function pluginStyle(plugin?: PluginWithIdDto): string | undefined {
  // `style` is read by TimelinePlugin but not part of the generated DisplayConfig type
  return (plugin?.display_config as { style?: string } | null | undefined)?.style;
}

export function pluginColor(plugin?: PluginWithIdDto): string {
  return extractBackgroundColor(pluginStyle(plugin)) ?? DEFAULT_SEGMENT_COLOR;
}

/**
 * @brief One legend entry per timeline plugin, in the rows display order.
 */
export function buildLegend(plugins: PluginWithIdDto[]): LegendEntry[] {
  return [...plugins]
    .sort((a, b) => (a.display_config?.order ?? Infinity) - (b.display_config?.order ?? Infinity))
    .map(plugin => ({
      id: plugin.data_property ?? plugin.name,
      label: plugin.display_config?.label ?? plugin.name,
      color: pluginColor(plugin),
    }));
}

export function buildSegmentDetails(
  segment: Segment,
  row?: GroupSegment | null,
  plugin?: PluginWithIdDto,
): SegmentDetails | null {
  const ms = toMs(segment);
  if (!ms) return null;
  const category = segment.algo_name_ ? "Algorithme" :
                  segment.id_emission ?  "Vérité terrain" : "Annotateur"
  return {
    id: segment.id,
    title: segment.titre_propre ?? row?.label ?? '',
    row: segment.sub_title ?? row?.content ?? String(segment.group),
    category,
    summary: segment.summary ?? segment.description,
    color: pluginColor(plugin),
    is_verified: segment.is_verified,
    startMs: ms.start,
    endMs: ms.end,
    durationMs: ms.end - ms.start,
  };
}
