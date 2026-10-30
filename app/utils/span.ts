import { DisplayZone, type PluginWithIdDto } from '~/api/generate'

/**
 * Plugins may still be configured with the legacy display zone instead of its
 * newer replacement (see `useAvailableZonesMap`), so both must be accepted
 * wherever a segment or group plugin is looked up.
 */
export const SEGMENT_DISPLAY_ZONES: DisplayZone[] = [DisplayZone.SPAN_MODAL_LEFT_SEGMENT, DisplayZone.SEGMENT]
export const GROUP_DISPLAY_ZONES: DisplayZone[] = [DisplayZone.GROUP_MODAL, DisplayZone.SPAN_GROUP]

/**
  * Type predicate for Span in text
  */
export function isSpan(span: AnySpan | undefined | null): span is Span {
  return span !== undefined && span !== null &&
    !('spans' in span) &&
    'tcin' in span
}

/**
  * Type predicate for SpanGroup
  */
export function isSpanGroup(span: AnySpan | undefined | null): span is SpanGroup {
  return span !== undefined && span !== null &&
        ('spans' in span)
}

/**
  * Type predicate for VirtualSpan
  */
export function isVirtualSpan(span: AnySpan | undefined | null ): span is VirtualSpan {
  return span !== undefined && span !== null &&
        !('tcin' in span) &&
        !('spans' in span)
}


const TRIM_CHARS = new Set(['.', ',', "'", ';', ' ', '\t', '\n', '\r', '\f', '\v']);

export function cleanText(text?: string): string {
  if (!text) return '';

  let start = 0;
  let end = text.length - 1;

  while (start <= end && TRIM_CHARS.has(text[start])) start++;
  while (end >= start && TRIM_CHARS.has(text[end])) end--;

  return text.slice(start, end + 1);
}

export function resolveSpanTypeTag(
  label?: string | null,
  tagLabel?: string | null,
): string {
  const existingTag = tagLabel?.trim()

  if (existingTag && existingTag.length <= 3) {
    return existingTag
  }

  const words = label?.trim().split(/[\s()]+/).filter(Boolean) ?? []

  if (words.length === 0) {
    return ''
  }

  if (words.length === 1) {
    return words[0]!.slice(0, 3).toUpperCase()
  }

  return (words[0]!.slice(0, 1) + words.at(-1)!.slice(0, 2)).toUpperCase()
}

export function isPluginValueRequired(plugin?: PluginWithIdDto | null): boolean {
  const displayConfig = plugin?.display_config
  if (!displayConfig) return false
  if (displayConfig.is_required != null) return Boolean(displayConfig.is_required)
  return Boolean(displayConfig.main_plugin || displayConfig.required_value)
}
