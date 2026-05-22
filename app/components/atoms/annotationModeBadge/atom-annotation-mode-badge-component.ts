

export default defineComponent({
  name: "AtomAnnotationModeBadge",
  setup() {

    const route = useRoute()

    const {email, mode} : { email: string, mode: "edit" | "read"} = route.query

    return {
      email,
      mode
    }
  }
})
