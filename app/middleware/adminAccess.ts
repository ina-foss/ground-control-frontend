export default defineNuxtRouteMiddleware(async (to: any, from: any) => {

    const {$application} = useService()

    const canManageAccessControl = $application.hasRole(Permission.GROUND_CONTROL_ACCESS_CONTROL_MANAGE)

    // try to access an access-control page without the right permission
    if(!canManageAccessControl){
        // warn the user about the forbidden access
        const toast = useNuxtApp().vueApp.config.globalProperties.$toast
        toast?.add({
            severity: "warn",
            summary: "Accès refusé",
            detail: "Vous n'avez pas la permission d'accéder à cette page.",
            life: 5000,
        })
        // keep the user on the page they came from, fall back to the dashboard on direct access
        return navigateTo(from?.fullPath && from.fullPath !== to.fullPath ? from.fullPath : "/dashboard")
    }
})
