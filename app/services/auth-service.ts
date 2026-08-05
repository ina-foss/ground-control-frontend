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
            // Base path for sub-path deployments (e.g. `/IAGC-801/`); `/` locally.
            const base = getBasePath()
            const origin = `${window.location.origin}${base.slice(0, -1)}`
            const settings: UserManagerSettings = {
                authority: `${config['authorityUrl']}`,
                client_id: config['clientId'],
                // `window.redirect_url` is only used to derive the base path;
                // the OIDC callback must land on the `/auth` page, which runs
                // `signinCallback()` to exchange the authorization code.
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
            // Les rôles applicatifs proviennent du /userinfo backend, fusionné
            // dans le profil OIDC (loadUserInfo).
            authStore.setDbRoles((user.profile?.roles as RoleResponse[]) ?? []);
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

    public signInRedirect(location: string) {
      if (window.location.search.search('state=') === -1) {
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
