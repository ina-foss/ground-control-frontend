import { getBasePath } from '../utils/base-path'

// Sub-path (per-ticket) deployments serve a single static build under a
// runtime prefix like `/IAGC-801/`. `app.baseURL` is baked to `/` at build
// time, but `nuxt:router` uses it both to create the router history and to
// compute the initial route from `window.location` — a mismatch there
// duplicates the prefix in the address bar (`/IAGC-801/IAGC-801/…`).
// So we patch the runtime config before `nuxt:router` (enforce pre = -20)
// reads it.
export default defineNuxtPlugin({
  name: 'runtime-base-path',
  order: -30,
  setup() {
    useRuntimeConfig().app.baseURL = getBasePath()
  },
})
