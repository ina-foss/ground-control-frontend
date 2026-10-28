import { useI18n } from "#imports";
import InfoCircleIcon from "@primevue/icons/infocircle";
import CheckIcon from "@primevue/icons/check";
import ExclamationTriangleIcon from "@primevue/icons/exclamationtriangle";
import TimesCircleIcon from "@primevue/icons/timescircle";

const SEVERITY_ICONS: Record<string, unknown> = {
  info: InfoCircleIcon,
  success: CheckIcon,
  warn: ExclamationTriangleIcon,
  error: TimesCircleIcon,
};

export default defineComponent({
  name: "AtomApiErrorToast",
  setup() {
    const { t } = useI18n();

    const copiedId = ref<string | null>(null);
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    // Same icon PrimeVue's own default (non-custom-template) message would have used.
    const severityIcon = (severity?: string) => SEVERITY_ICONS[severity ?? "info"] ?? InfoCircleIcon;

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
      detailText,
    };
  },
});
