import _ from 'lodash';
import {useService, useI18n} from '#imports';
import { ref,watch } from 'vue';
import AmaliaPlayerService from '~/services/amalia-player-service';
import { usePlayer } from '~/composables/usePlayer';

export default defineComponent({
  name: "AtomVideoAmalia",
  emits: ["timecode-update",'update:focusPlayer'],
  props: {
    media_params: {
      type: Object,
      default: () => null
    },
    media_type: {
      type: String as PropType<MediaType>
    },
    locals: {
      type: Object,
      default: () => null
    },
    videoSrc: {
      type: String,
      default: ''
    },
    focusPlayer: {
      type: Boolean,
      default: false
    },
    /**
     * Le player (video + barre d'actions) se dimensionne pour tenir entierement dans son parent
     **/
    fitContainer: {
      type: Boolean,
      default: false
    },
    withTC: {
      type: Boolean,
      default: false,
    }
  },
  setup(props, { emit,expose }) {

    const settingIcon = '/icons/icons-svg/icons-svg/setting-icon.svg'

    let $amalia : AmaliaPlayerService
    const {$application} = useService()
    const { media_params,media_type,locals,videoSrc, withTC } = toRefs(props)
    const { t } = useI18n();
    const myplayer = ref()
    let lastIndex = 0
    const dynamicSrc = ref()
    const dynamicTumbnails = ref()
    let dynamicBackwardsSrc = ref()
    const downloadUrl = ref()
    const waveformUrl = ref()
    const {unixToTimestamp} = $application
    const {getHistory, consumeTimecode} = useTimecodeHistory()

    const categories = ref([]);
    const selectedCategories = ref([]);

    const { options } = storeToRefs(useOptions())

    let amaliaOptionPM

    function retrieveLocalStorage() {
      const localStorageValues = amaliaOptionPM.get()?.items;
      if (localStorageValues) selectedCategories.value = localStorageValues;
    };

    watch(
      () => selectedCategories.value,
      (value) => {
        amaliaOptionPM.save(value);
      },
      {deep:true}
    );

    const timecodeHistory = getHistory

    const showRollback = computed(()=>{
      return timecodeHistory.value.length > 0
    })
    const focusPlayerModel  = computed({
      get: () =>  props.focusPlayer,
      set: (value) => emit('update:focusPlayer', value)
    })

    const resizeIcon = computed(() =>
      focusPlayerModel.value ? 'pi pi-arrow-down-left-and-arrow-up-right-to-center' : 'pi pi-arrow-up-right-and-arrow-down-left-from-center'
    )
    const resizeLabel = computed(() =>
      focusPlayerModel.value
        ? t('player.actions.shrink')
        : t('player.actions.expand')
    )
    const actionsRef = ref<HTMLElement | null>(null)
    const isCompact = ref(false)
    let observer: ResizeObserver | null = null

    const isFullscreen = ref(false)

    const getFullscreenElement = () =>
      (document.fullscreenElement ?? (document as any).webkitFullscreenElement ?? null) as HTMLElement | null

    const exitFullscreen = () =>
      (document.exitFullscreen ?? (document as any).webkitExitFullscreen)?.call(document)

    // Amalia demande le plein ecran sur un div interne a son shadow DOM
    // (div.media-player), qui est donc inatteignable en CSS et empeche #PLAYER
    // d'etre l'element plein ecran. On intercepte ses deux declencheurs (bouton
    // et raccourci) pour passer #PLAYER en plein ecran nous-memes et le styler.
    const toggleFullscreen = () => {
      const host = myplayer.value
      if (!host) return

      // Comparer a #PLAYER : un plein ecran detenu par un autre element (dialog,
      // autre player) ne doit pas etre ferme a sa place.
      if (getFullscreenElement() === host) {
        exitFullscreen()
      } else {
        (host.requestFullscreen ?? (host as any).webkitRequestFullscreen)?.call(host)
      }
    }

    const onFullscreenControlClick = (event: MouseEvent) => {
      if (!myplayer.value) return

      const fromFullscreenControl = event
        .composedPath()
        .some((node) => node instanceof Element && node.classList.contains('toggleFullScreen'))
      if (!fromFullscreenControl) return

      event.stopPropagation()
      event.preventDefault()
      toggleFullscreen()
    }

    const isEditableTarget = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

    // Amalia ecoute 'f' sur document : on passe avant lui (capture) pour rediriger
    // le plein ecran sur #PLAYER, en laissant la touche aux champs de saisie.
    const onFullscreenShortcut = (event: KeyboardEvent) => {
      if (event.key !== 'f' || event.ctrlKey || event.metaKey || event.altKey) return
      if (!myplayer.value) return
      // composedPath()[0] et non event.target : sur un ecouteur document, la cible
      // d'un evenement issu d'un shadow DOM est retargetee vers son hote.
      if (isEditableTarget(event.composedPath()[0])) return

      // Uniquement quand on prend la main : cet ecouteur est en capture sur
      // document, il precede donc tous les raccourcis de l'application.
      event.stopPropagation()
      event.preventDefault()
      toggleFullscreen()
    }

    const onFullscreenChange = () => {
      const fullscreenElement = getFullscreenElement()
      const host = myplayer.value

      // Filet : par un chemin non intercepte (Entree sur le bouton, 'f' dans un
      // champ de saisie), Amalia passe son div interne au shadow DOM en plein
      // ecran. Cet etat etant instylable, on le referme.
      if (host && fullscreenElement && fullscreenElement !== host && host.contains(fullscreenElement)) {
        exitFullscreen()
        return
      }

      // fullscreenchange est un evenement document : il se declenche aussi pour
      // des elements etrangers au player, qui n'ont pas a relayouter l'appli.
      const playerIsFullscreen = !!host && fullscreenElement === host
      if (playerIsFullscreen === isFullscreen.value) return

      isFullscreen.value = playerIsFullscreen
      window.dispatchEvent(new Event('resize'));
    }

    const isPipSupported = computed(() => 'documentPictureInPicture' in window)
    const isPipActive = ref(false)
    let pipWindow: Window | null = null
    let placeholder: Comment | null = null
    let pipResizeHandler: (() => void) | null = null

    function copyStyles(win: Window) {
      document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
        win.document.head.appendChild(node.cloneNode(true))
      })
    }

    function restorePlayer() {
      if (pipWindow && pipResizeHandler) {
        pipWindow.removeEventListener('resize', pipResizeHandler)
      }
      pipResizeHandler = null
      if (placeholder && myplayer.value) {
        placeholder.replaceWith(myplayer.value)
      }
      placeholder = null
      pipWindow = null
      isPipActive.value = false
      // Forcer le recalcul du player amalia
      window.dispatchEvent(new Event('resize'))
    }

    async function togglePip() {
      if (isPipActive.value) {
        pipWindow?.close()
        return
      }
      if (!myplayer.value || !isPipSupported.value) return

      // appel direct dans le handler de clic = user-gesture preserve
      pipWindow = await (window as any).documentPictureInPicture.requestWindow({
        width: myplayer.value.clientWidth,
        height: myplayer.value.clientHeight,
      })

      copyStyles(pipWindow!)

      // centrer le lecteur dans la fenetre PiP (sinon il s'affiche en haut a gauche)
      const pipBody = pipWindow!.document.body
      pipBody.style.margin = '0'
      pipBody.style.height = '100vh'
      pipBody.style.display = 'flex'
      pipBody.style.alignItems = 'center'
      pipBody.style.justifyContent = 'center'
      pipBody.style.backgroundColor = '#000'

      // laisser un repere pour restaurer la div a sa place d'origine
      placeholder = document.createComment('pip-player')
      myplayer.value.parentElement?.insertBefore(placeholder, myplayer.value)
      pipWindow!.document.body.append(myplayer.value)
      isPipActive.value = true

      // le lecteur Amalia ecoute le resize de la fenetre principale : on reemet
      // un resize cote fenetre principale quand la fenetre PiP est redimensionnee
      pipResizeHandler = () => window.dispatchEvent(new Event('resize'))
      pipWindow!.addEventListener('resize', pipResizeHandler)

      pipWindow!.addEventListener('pagehide', restorePlayer)
    }

  const visibleRight = ref(false);
  const audioCategories = computed(() => [
    { name: t('player.config.video.backward5Seconds'), key: "backward-5seconds" },
    { name:  t('player.config.video.forward5Seconds'), key: "forward-5seconds" },
    { name: t('player.config.video.backwardStart'), key: "backward-start" },
    { name: t('player.config.video.forwardEnd'), key: "forward-end" },
    { name: t('player.config.video.forward'), key: "forward" }
  ]);


  const videoCategories = computed(() => [
    { name: t('player.config.video.backward5Seconds'), key: "backward-5seconds" },
    { name:  t('player.config.video.forward5Seconds'), key: "forward-5seconds" },
    { name: t('player.config.video.backwardStart'), key: "backward-start" },
    { name: t('player.config.video.forwardEnd'), key: "forward-end" },
    { name: t('player.config.video.forward'), key: "forward" }
  ]);

    watch([selectedCategories, visibleRight], async () => {
      const unselectedCategories=categories.value.filter(cat => !selectedCategories.value.includes(cat.key)).map(cat => cat.key);
      if (visibleRight.value === false && $amalia && $amalia.reloadConfig)  {
        $amalia.reloadConfig(unselectedCategories)
      }
    }, { deep: true });


    onMounted(async () => {
      document.addEventListener('fullscreenchange', onFullscreenChange)
      document.addEventListener('webkitfullscreenchange', onFullscreenChange)
      myplayer.value?.addEventListener('click', onFullscreenControlClick, true)
      document.addEventListener('keydown', onFullscreenShortcut, true)

      await Promise.all([hlsPlayer(), playerParams()]).then(async ()=>{
        if (dynamicSrc.value) {
          const mediaType = getMediaType(videoSrc.value);

          if (mediaType === 'audio') {
            categories.value = audioCategories.value;
          } else {
            categories.value = videoCategories.value;
          }
          selectedCategories.value = categories.value.map(cat => cat.key);
          amaliaOptionPM = usePersistence(
                `ground-control-amalia-${mediaType}-preference`,
                selectedCategories.value,
              );
          retrieveLocalStorage()

          const unselectedCategories=categories.value.filter(cat => !selectedCategories.value.includes(cat.key)).map(cat => cat.key);
          $amalia = await usePlayer(myplayer.value,'PLAYER', dynamicSrc.value, media_params.value, dynamicTumbnails?.value || "", getMediaType(videoSrc.value),waveformUrl?.value ||"",dynamicBackwardsSrc?.value || "",media_type?.value || null, unselectedCategories)

        }
      });

      if (!actionsRef.value) return
      observer = new ResizeObserver(entries => {
        const width = entries[0].contentRect.width
        isCompact.value = width < 330
      })
      observer.observe(actionsRef.value)
    })

    onBeforeUnmount(() => {
      observer?.disconnect()
      pipWindow?.close()
      myplayer.value?.removeEventListener('click', onFullscreenControlClick, true)
      document.removeEventListener('keydown', onFullscreenShortcut, true)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange)
    })

    function handleRewindTimecode(index?:any) {
      const tc = consumeTimecode(index)
      $amalia.updateCurrentTc(unixToTimestamp(tc))
      seek()
    }

    const hlsPlayer = async () => {
      if(media_type.value ===MediaType.HLS){
        const content = await fetchVideoStream(videoSrc)
        const src = `data:application/vnd.apple.mpegurl;base64,${content}`
        dynamicSrc.value = src
      }
      else{
        dynamicSrc.value = videoSrc.value
      }
    }

    async function fetchVideoStream(url) {
      const response = await fetch(url.value);
      const videoHls = response.text();
      return videoHls;
    }

    const getMediaType=(url:string)=>{
      const parsedUrl = new URL(url);
      if(media_type.value ===MediaType.MP4) return 'video'
      if(media_type.value ===MediaType.MP3) return 'audio'
      return parsedUrl.searchParams.get("typemedia")??""
    }

    const playerParams = async () => {
      if (media_params.value?.thumbnail_base_url) {
        dynamicTumbnails.value = await fetchRedirectUrl(media_params.value?.thumbnail_base_url)
      }
      if (media_params.value?.waveform_base_url) {
        waveformUrl.value = await fetchRedirectUrl(media_params.value?.waveform_base_url)
      }
      if (media_params.value?.backwardsSrc_url) {
        dynamicBackwardsSrc.value = await fetchRedirectUrl(media_params.value?.backwardsSrc_url)
      }
    }

    async function fetchRedirectUrl(url: string) {
      const response = await fetch(url, {headers:media_params.value?.headers??new Headers()}).then((resp) => {
        return resp.text()
      });
      return response;
    }

    const seek = async (fromHistory?: boolean) => {
      if (myplayer.value) {
        const currentTime = $amalia.callSeek() // retreive the current time of the video
        let startIndex = 0
        let endIndex = locals.value.length - 1
        while (Math.abs(startIndex - endIndex) > 1) { // binary search of the 2 segments surruonding the videotime
          const mid = Math.floor(((endIndex + startIndex) / 2))
          $application.unixToTimestamp(locals.value[mid].tcin) >= currentTime ? endIndex = mid : startIndex = mid
        }

        const bestIndex = currentTime < $application.unixToTimestamp(locals.value[endIndex].tcin) ? startIndex : endIndex

        emit('timecode-update', {tcin: currentTime, lastIndex: lastIndex, bestIndex: bestIndex, fromHistory: fromHistory}) // emit both times to scroll and adapt css
        lastIndex = bestIndex
      }
    }
    const annotation_type = inject('annotation_type')

    expose({seek, consumeTimecode: handleRewindTimecode});

    return {
      showRollback,
      handleRewindTimecode,
      withTC,
      seek,
      myplayer,
      dynamicSrc,
      visibleRight,
      categories,
      selectedCategories,
      focusPlayerModel,
      options,
      t,
      resizeIcon,
      resizeLabel,
      actionsRef,
      isCompact,
      isFullscreen,
      annotation_type,
      isPipSupported,
      isPipActive,
      togglePip
    }
  }



})
