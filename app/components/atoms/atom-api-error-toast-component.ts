import { useI18n } from "#imports";

// Glyph drawn in white inside the coloured round badge.
const SEVERITY_ICONS: Record<string, string> = {
  info: "pi-info",
  success: "pi-check",
  warn: "pi-exclamation",
  error: "pi-times",
};

const SEVERITY_COLORS: Record<string, string> = {
  info: "var(--info-state)",
  success: "var(--success-state)",
  warn: "var(--warning-state)",
  error: "var(--error-state)",
};

export default defineComponent({
  name: "AtomApiErrorToast",
  setup() {
    const { t } = useI18n();

    const copiedId = ref<string | null>(null);
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    const severityIcon = (severity?: string) => SEVERITY_ICONS[severity ?? "info"] ?? SEVERITY_ICONS.info;
    const severityColor = (severity?: string) => SEVERITY_COLORS[severity ?? "info"] ?? SEVERITY_COLORS.info;

    // `detail` is a plain string for regular toasts, but an object (`{ text, copy }`) for the
    // ones routed through error-handler.ts, which also carries the copy-to-clipboard payload.
    const detailText = (detail: any) => typeof detail === "string" ? detail : detail?.text;

    const copy = async (message: any) => {
      try {
        await navigator.clipboard.writeText(message.detail.copy);
        copiedId.value = message.id;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => (copiedId.value = null), 2000);
      } catch (e) {
        console.error("Failed to copy error to clipboard", e);
      }
    };

    return {
      t,
      copiedId,
      copy,
      severityIcon,
      severityColor,
      detailText,
    };
  },
});
