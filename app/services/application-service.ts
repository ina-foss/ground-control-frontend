import { client } from '~/api/generate/client.gen'
import { getApplicationConfiguration } from "./dynamic-configuration-service";
import { useAuth } from "../stores/auth";
import { storeToRefs } from "pinia";
import { useI18n } from '#imports'
import { User } from '~/api/generate';

/**
 * Services used throught the application
 *
 * Args:
 *  authStore (Store) : Instance of the pinia store which handles users.
 *
 * Mehthods
 *  - checkUser() -> void
 *  - setupHeader() -> void
 */
export default class ApplicationService {

  /**
   * Constructor that bind the right context
   */
  constructor() {
    this.extractRGB = this.extractRGB.bind(this)
  }

  private authStore = useAuth();

  public setupHeader() {
    const { access_token } = storeToRefs(this.authStore);

    try{
      const config = getApplicationConfiguration()
      if (!config['apiBasePath']) {
        throw new Error('API base path is not defined')
      }

      client.setConfig({
        auth : () => access_token.value,
        baseURL: config['apiBasePath'] as string
      })

      // client.interceptors.request.use(request=>{
      //   request.headers.set("Authorization",`Bearer ${access_token.value}`)
      //   return request
      // })

    } catch(e){
      console.error('Failed to setup application service headers: ', e)
    }

    return { Authorization: `Bearer ${access_token?.value}` };
  }


  /**
   * Convert an color code in Hexadecimal in to a RGB one
   * @param hexColor hexColor
   */
  public extractRGB(hexColor) {
    const rgbaColor = hexToRgba(hexColor, 0.5);
    const rgba = rgbaColor?.replace(/(?:^rgba?\()|\s+|(?:\)$)/g, '').split(',');
    return rgba.slice(0, 3);
  }

  public async checkUser() {
    const { userEmail, user } = storeToRefs(this.authStore);

    if (!user.value || !user.value.profile) {
      return;
    }

    const role = user.value.profile.roles ? user.value.profile.roles[2] : 'default';

    const response = ref(await User.getUserByEmailUserGet({query: {email: userEmail.value}}));
    if (response.value == null) {
      await User.createUserUserPost({
        body: {
          email: userEmail.value,
          role: role
        }
      }).then((response));
    }
  }

  /**
   * Rôles applicatifs de l'utilisateur (source unique : /userinfo via le store).
   * @returns {string[]} Liste des noms de rôles/permissions
   */
  public getUserRoles(): string[] {
    const { userRoles } = storeToRefs(this.authStore);
    return userRoles.value;
  }

  /**
   * Vérifie si l'utilisateur possède le rôle / la permission donné.
   * Délègue au store d'authentification (rôles chargés depuis /userinfo).
   */
  public hasRole(role: string): boolean {
    return this.authStore.hasRole(role);
  }

  public formatDate (dateString)  {
    const { locale } = useI18n()
     return new Date(dateString).toLocaleDateString(
      locale.value === 'en' ? 'en-US' : 'fr-FR',
      {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      }
    )
  }

  public extractTextFromSpan(node: Element | Node |null, isTrim = true): string | null {
    if (node !== null && node instanceof Node) {

      const clone = node.cloneNode(true) as Element;

      if (clone && typeof (clone as Element).querySelectorAll === 'function') {
        (clone as Element).querySelectorAll("bg, tag").forEach(el => el.remove());
        (clone as Element).querySelectorAll("*").forEach(el => {
          if (/^multitag\d+$/i.test(el.localName)) el.remove();
        });
      }
      // TreeWalker : récupère uniquement les textes
      const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
      let text = "";
      let current: Node | null;

      while ((current = walker.nextNode())) {
        const t = isTrim ? current.nodeValue?.trim() : current.nodeValue ;
        if (t) text += t;
      }

      return isTrim ? text.trim() : text ;
    }
    return null
  }
}
