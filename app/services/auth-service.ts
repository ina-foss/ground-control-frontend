import type { User, UserManagerSettings} from "oidc-client-ts";
import { UserManager, WebStorageStateStore } from "oidc-client-ts";
import { getApplicationConfiguration } from "./dynamic-configuration-service";
import { useAuth } from "../stores/auth";
import { useService } from "../composables/useService"
import { getBasePath } from "../utils/base-path"
import type { RoleResponse } from "~/api/generate";

export default class AuthService {
    authStore = useAuth();
    private userManager!: UserManager;
    private isRenewing = false; // Prevent multiple simultaneous renewals

    constructor() {
        this.initializedOidc();
    }

    private initializedOidc() {
        try {
            const config = getApplicationConfiguration()
            const origin = window.location.origin
            const settings: UserManagerSettings = {
                authority: `${config['authorityUrl']}`,
                client_id: config['clientId'],
                // Callback URIs stay at the origin root, independent of the
                // base path, so the OIDC client only needs exact redirect URIs.
                // Sub-path deployments announce their base to the serving proxy
                // through a cookie instead (see `setBasePathCookie`).
                redirect_uri: `${origin}/auth`,
                silent_redirect_uri: `${origin}/silent-refresh`,
                post_logout_redirect_uri: origin,
                response_type: "code",
                userStore: new WebStorageStateStore(),
                loadUserInfo: true,
                metadataSeed: {
                  userinfo_endpoint: `${config.apiBasePath}/userinfo`
                }
            };
            this.userManager = new UserManager(settings);
            const authStore = useAuth();
          this.userManager.events.addAccessTokenExpiring(() => {
            /* eslint-disable no-console */
            if (!this.isRenewing) {
              console.log("⏳ Token va expirer, tentative de renouvellement...");
              this.renewToken();
            }
          });

          // Détecte que le token a expiré (fail du silent renew)
          this.userManager.events.addAccessTokenExpired(() => {
             
            console.warn("⛔ Token expiré et non renouvelé !");
            this.isRenewing = false;
          });

          // Quand un nouveau token est chargé (ex: après renew)
          this.userManager.events.addUserLoaded((user) => {
            /* eslint-disable no-console */
            console.info(
              "✅ Token renouvelé / utilisateur chargé :",
              user?.profile?.name || "(anonyme)",
            );
            authStore.setUpUserCredentials(user);
            this.isRenewing = false;
            if (import.meta.client) {
              const { $application } = useService();
              $application.setupHeader();
            }
          });

          this.userManager.events.addUserUnloaded(() => {
            /* eslint-disable no-console */
            console.info("🚪 Utilisateur déconnecté");
            authStore.clearUserSession();
          });

          this.userManager.events.addSilentRenewError((err) => {

            console.error("❌ Erreur pendant silent renew :", err);
          });

        } catch (error) {
            console.error(error);
        }
    }

    // Lets the proxy route the root-level OIDC callbacks back to a sub-path
    // deployment (e.g. `/IAGC-801/`). No-op when the app is served at `/`.
    private setBasePathCookie() {
        const base = getBasePath()
        if (base === '/') return
        document.cookie = `gc_base_path=${base}; path=/; max-age=300; SameSite=Lax`
    }

    public signInRedirect(location: string) {
      if (window.location.search.search('state=') === -1) {
        this.setBasePathCookie();
        return this.userManager.signinRedirect({url_state: location});
      }
    }

    public signInCallback() {
        return this.userManager.signinCallback();
    }

    public renewToken(): Promise<User|null> {
        if (this.isRenewing) {
          /* eslint-disable no-console */
          console.log("⏸️ Renouvellement déjà en cours, skip...");
          return Promise.resolve(null);
        }
        this.isRenewing = true;
        this.setBasePathCookie();
        return this.userManager.signinSilent().catch((err) => {
          this.isRenewing = false;
          throw err;
        });
    }

    public logout(): Promise<void> {
        return this.userManager.signoutRedirect();
    }

    public getUser(): Promise<User | null> {
        return this.userManager.getUser();
    }
}
