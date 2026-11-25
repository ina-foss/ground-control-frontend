<template>
  <div class="flex flex-col justify-center items-center gap-4 h-96">
    <span>{{ $t("home.auth") }}</span>
    <div>
      <i class="pi pi-spin pi-spinner text-6xl text-primary" />
    </div>
  </div>
</template>

<script setup>
import { useService } from "@/composables/useService";
import { useAuth } from "@/stores/auth";
import { onMounted, nextTick } from "vue";

const services = useService();
const authStore = useAuth();

const authenticateOidc = async () => {
  try {
    const callbackUser = await services.$auth.signInCallback();
    /* eslint-disable no-console */
    console.log("✅ Callback OIDC réussi, chargement utilisateur complet...");

    // Get the complete user with all claims loaded (including roles)
    const completeUser = await services.$auth.getUser();
    if (!completeUser) {
      throw new Error("Impossible de récupérer l'utilisateur complet");
    }

    console.log("✅ Utilisateur complet chargé, mise à jour du store...");

    // Update auth store with complete user credentials
    authStore.setUpUserCredentials(completeUser);
    services.$application.setupHeader();

    // Wait for Vue to propagate reactive changes
    await nextTick();

    // Redirect to the original URL or home
    /* eslint-disable no-undef */
    console.log("✅ Redirection vers:", callbackUser.url_state || "/");
    await navigateTo(callbackUser.url_state || "/");
  } catch (error) {
    /* eslint-disable no-console */
    console.error("❌ Erreur lors du callback OIDC:", error);

    // If callback fails (e.g., state mismatch), try to get existing user
    try {
      const existingUser = await services.$auth.getUser();
      if (existingUser && !existingUser.expired) {
        console.log("✅ Utilisateur déjà authentifié, mise à jour du store...");
        // Update auth store with user credentials
        authStore.setUpUserCredentials(existingUser);
        services.$application.setupHeader();
        // Wait for Vue to propagate reactive changes
        await nextTick();
        /* eslint-disable no-undef */
        console.log("✅ Redirection vers /");
        await navigateTo("/");
        return;
      }
    } catch (getUserError) {
      console.error("❌ Impossible de récupérer l'utilisateur:", getUserError);
    }

    // If all fails, redirect to login
    console.log("🔒 Redirection vers le login");
    await services.$auth.signInRedirect("/");
  }
};

// Use onMounted to handle async logic
onMounted(async () => {
  await authenticateOidc();
});
</script>
