import {useAuth} from "~/stores/auth";


export default defineNuxtRouteMiddleware(async (to: any) => {

    const {userEmail } = useAuth()
    const {mode,email,project_id} : { mode: "edit" | "read", email: string, project_id: number} = to.query
    const {$application} = useService()

    // try to access somone else's annotation in edit mode
    if(mode === "edit" && email != userEmail ){
        return await navigateTo(`/projects/${project_id}`)
    }

    // try to review somone else's annotation without the right permission
    if(mode === "read" && email &&  email != userEmail && !$application.hasRole(Permission.GROUND_CONTROL_ANNOTATION_REVIEW)){
        return await navigateTo(`/projects/${project_id}`)
    }
})
