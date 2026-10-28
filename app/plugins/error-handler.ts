import { defineNuxtPlugin } from "#app";
import { useToast } from "primevue/usetoast";

const buildCopyPayload = (error: any) => {
  const body = error?.body ?? error?.data;
  if (body && typeof body === "object") return body;
  return {
    title: error?.title,
    message: error?.message,
    status: error?.status,
    url: error?.url,
    detail: body ?? error?.cause,
  };
};

export default defineNuxtPlugin((nuxtApp) => {
  const toast = useToast();
  nuxtApp.provide("handleApiError", (error: any) => {
    const isApiError = error instanceof Error
    if (isApiError) console.error("🚨 API Error Caught:", error)
    toast.add({
      severity: "error",
      // Validation errors (plain `{message, title}` objects, or `new Error(title, {cause})`
      // as in useSpanService.ts) always carry their own title/message pair — show it like a
      // normal toast (summary + detail) instead of leaving summary blank.
      summary: isApiError
        ? nuxtApp.$i18n.t("error.toast.title")
        : (error?.title ?? error?.message),
      detail: {
        text: isApiError
          ? undefined
          : (error?.cause ?? (error?.title ? error?.message : undefined)),
        copy: JSON.stringify(buildCopyPayload(error), null, 2)
      },
      life: 9000,
    });

  });
});
