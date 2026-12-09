export default defineNuxtRouteMiddleware(async (to: any, from: any) => {

    const {$application} = useService()

    const canManageAccessControl = $application.hasRole(Permission.GROUND_CONTROL_ACCESS_CONTROL_MANAGE)

    // try to access an access-control page without the right permission
    if(!canManageAccessControl){
        // no previous page to stay on (direct/cold access: `from` is Vue Router's
        // START_LOCATION, which has no matched route). This goes through a real HTTP
        // redirect, so the toast can't be shown here - the destination page shows it
        // once its layout (and <Toast/>) is actually mounted, see default.vue.
        if (!from?.matched?.length || from.fullPath === to.fullPath) {
            return navigateTo({ path: "/dashboard", query: { accessDenied: "true" } })
        }
        // the page we came from is already mounted, so its <Toast/> is already listening
        const toast = useNuxtApp().vueApp.config.globalProperties.$toast
        toast?.add({
            severity: "warn",
            summary: "Accès refusé",
            detail: "Vous n'avez pas la permission d'accéder à cette page.",
            life: 5000,
        })
        // cancel the navigation so the user stays on the page they came from
        return abortNavigation()
    }
})
