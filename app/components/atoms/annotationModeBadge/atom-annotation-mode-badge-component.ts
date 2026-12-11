export default defineComponent({
  name: "AtomAnnotationModeBadge",
  setup() {

    const route = useRoute()

    const { t } = useI18n()

    const {email, mode} : { email: string, mode: "edit" | "read"} = route.query

    return {
      email,
      mode,
      t
    }
  }
})
