declare global {
  interface Window {
    /**
     * Absolute app URL injected at deploy time for sub-path (per-ticket)
     * deployments, e.g. `https://host/IAGC-801/` (a trailing `/auth` segment
     * is tolerated and stripped). Only used to derive the base path.
     * Absent in local dev.
     */
    redirect_url?: string
  }
}

/**
 * Runtime base path for sub-path deployments (e.g. `/IAGC-801/` review envs).
 *
 * A single static build is served under an arbitrary prefix by an outer proxy
 * that strips the prefix before nginx. The prefix only survives in the browser
 * URL, so `app.baseURL` must be patched at runtime (see
 * `plugins/00.runtime-base-path.client.ts`). The OIDC callbacks stay at the
 * origin root; `auth-service.ts` hands the base to the proxy through a cookie
 * so it can route them back to the right deployment.
 *
 * The base is derived from the deploy-injected `window.redirect_url` so no
 * extra injection point is needed. Falls back to `/` in local dev.
 * Always returns a value with leading and trailing slashes (`/` or `/xxx/`).
 */
export function getBasePath(): string {
  if (import.meta.server || typeof window === 'undefined') return '/'

  const redirect = window.redirect_url
  if (!redirect) return '/'

  try {
    const path = new URL(redirect, window.location.origin).pathname
    const base = path.replace(/\/auth\/?$/, '/')
    if (!base || base === '/') return '/'
    return base.endsWith('/') ? base : `${base}/`
  } catch (error) {
    console.error('getBasePath: failed to derive base path from window.redirect_url', redirect, error)
    return '/'
  }
}
