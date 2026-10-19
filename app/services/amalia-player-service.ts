import {VideoPlayerConfig} from './video-player-config';
import {AudioPlayerConfig} from "./audio-player-config";
import type {MediaType} from "~/api/generate";
import pkg from '../../package.json';
const dependencies = pkg.dependencies;

/**
  * True when source loaded
  */
let amaliaSourceLoaded = false;

export default class AmaliaPlayerService {
  public static TAG_PLAYER_TAG = 'amalia-player';
  public static TAG_CONTROL_BAR = 'amalia-control-bar';
  public static TAG_HISTOGRAM = 'amalia-histogram';
  public static TAG_TRANSCRIPTION = 'amalia-transcription';
  public player!: HTMLElement;
  public playerConfiguration: any;

  public serviceReady : Promise<void>

  public mediaPlayerElement  = null

  public playerContainer: HTMLElement | undefined
  public  playerId: string | null = null
  public  src: string | null = null
  public media_params: any
  public dynamicTumbnails: string | null = null
  public dynamicBackwardsSrc: string | null = null
  public mediatype: string | null = null
  public media_Type: string | null = null
  public waveformUrl:string | null = null
  public customConfig?:Array<string> | null = null

  // Readiness timers kept on the instance so destroy() can cancel them if the
  // service is torn down before the media duration resolves.
  private readyInterval?: ReturnType<typeof setInterval>
  private readyTimeout?: ReturnType<typeof setTimeout>

  public constructor(
    playerContainer: HTMLElement,
    playerId: string,
    src: string,
    media_params:any,
    dynamicTumbnails:string,
    readonly media_type: string,
    readonly waveform_url:string ,
    readonly dynamic_backwards_src:string,
    mediatype:string,
    customConfig?:Array<string>
  ){

    this.readyTimeout = setTimeout(() => {
      clearInterval(this.readyInterval)
      throw new Error('AmaliaPlayerService: timed out waiting for mediaElement')
    }, 15000)

    // update serviceReady when mediaPlayerElement exists
    this.serviceReady = new Promise((resolve)=>{
      this.readyInterval = setInterval(()=>{
        if ( this.getPlayers()?.[0]?.mediaPlayerElement?.getMediaPlayer()?.mediaElement?.duration ){
          clearInterval(this.readyInterval)
          clearTimeout(this.readyTimeout)
          this.mediaPlayerElement = this.getPlayers()[0].mediaPlayerElement
          resolve()
        }
      },50)

      // add player to the DOM
      const playerElement = this.createPlayer(playerId, src,media_params,dynamicTumbnails , media_type,waveform_url,dynamic_backwards_src,mediatype,customConfig);
      playerContainer.appendChild(playerElement)

      this.playerContainer = playerContainer
      this.playerId = playerId
      this.customConfig = customConfig
      this.waveformUrl = waveform_url
      this.dynamicBackwardsSrc = dynamic_backwards_src
      this.media_Type = media_type
      this.mediatype = mediatype
      this.src = src
      this.dynamicTumbnails = dynamicTumbnails

    })

  }

  waitUntilServiceReady(): Promise<void> {
    return this.serviceReady
  }

  public reloadConfig(newConfig: Array<string>){
    const updatedPlayer = this.createPlayer(this.playerId, this.src,this.media_params,this.dynamicTumbnails , this.media_type,this.waveform_url,this.dynamicBackwardsSrc,this.mediatype,newConfig);
    this.playerContainer.removeChild(this.playerContainer.firstChild);
    this.playerContainer?.appendChild(updatedPlayer)
  }

  private loadSource() {
    const version = extractSemver(dependencies['@ina/amalia']);
    // Resolve against the deploy-injected <base href="/IAGC-XXX/"> for sub-path deployments ("/" otherwise).
    const baseHref = document.querySelector('base')?.getAttribute('href') ?? '/';
    const scriptSrc = `${baseHref.endsWith('/') ? baseHref : `${baseHref}/`}amalia/amalia-${version}.min.js`;
    const scriptElement = document.querySelector(`script[src="${scriptSrc}"]`);
    if (scriptElement) {
      amaliaSourceLoaded = true;
    }
    if (amaliaSourceLoaded) {
      return;
    } else {
      const script = document.createElement('script');
      script.setAttribute('type', 'module');
      script.src = scriptSrc;
      document.body.appendChild(script)
      amaliaSourceLoaded = true;
    }
  }

  public configurePlayer(mediaSrc: string, urlStreamPlayBack?: string, thumbnailBaseUrl?: string, mediaType?: string,
                         aspectRatio?: string, audioTracks?: Array<{
      track: number,
      language: string,
      isDefault: boolean
    }>, tcOffset = 0, startTc = 0,waveformUrl?:string,
                         media_type?:string,customConfig?:Array<string>) {
    this.playerConfiguration = mediaType == 'video' ? new VideoPlayerConfig() : new AudioPlayerConfig();
    this.playerConfiguration.player.src = mediaSrc;
    this.playerConfiguration.player.hls.config.startPosition = Math.max(0, startTc);
    if(media_type as MediaType ===MediaType.HLS){
      this.playerConfiguration.player.hls.enable= true;
    }
    if (urlStreamPlayBack) {
      this.playerConfiguration.player.backwardsSrc = urlStreamPlayBack;
    }
    this.playerConfiguration.tcOffset = tcOffset;
    this.playerConfiguration.debug = false;
    this.playerConfiguration.logLevel = 'info';
    this.playerConfiguration.displaySizes = {
      large: 300,
      medium: 300,
      small: 300,
      xsmall: 140
    };
    this.playerConfiguration.dataSources = [];
    if (mediaType != '') {
      this.configureControlBar(mediaType, aspectRatio, customConfig)
    }
    if ((thumbnailBaseUrl && thumbnailBaseUrl !== '')) {
      this.playerConfiguration.thumbnail.baseUrl = `${thumbnailBaseUrl}?width=320`;
    }
    if (mediaType === 'audio' && waveformUrl != '') {
      this.configPlayerAudio(waveformUrl);
    }
    if (audioTracks && audioTracks.length > 0) {
      const configAudioTrack = []
      for (let i = 0; i < audioTracks.length; i++) {
        configAudioTrack.push({track: audioTracks[i].track, label: audioTracks[i].language})
      }
      this.playerConfiguration.pluginsConfiguration["CONTROL_BAR-PLAYER"].data.find((x: any) => x.control == 'volume').data.tracks = configAudioTrack;
    }

  }
  private configureControlBar(mediaType?: string, aspectRatio?: string, customConfig?: Array<string>) {
    //if (mediaType === 'video') {
      this.playerConfiguration.player.ratio = aspectRatio;
    /*} else {
      this.updateControlbarConfig('backward-5seconds');
      this.updateControlbarConfig('forward-5seconds');
      this.updateControlbarConfig('aspectRatio');
    }*/
    if (customConfig) {
      customConfig.forEach(x => this.updateControlbarConfig(x))
    }
  }

  private configPlayerAudio(waveformUrl: string): void {
    this.playerConfiguration.dataSources.push({ 'url': waveformUrl + '?canal=0&format=1024&mid=waveform-1024-0' });
    this.playerConfiguration.dataSources.push({ 'url': waveformUrl + '?canal=1&format=1024&mid=waveform-1024-1' });
    this.playerConfiguration.dataSources.push({ 'url': waveformUrl + '?canal=0&format=4096&mid=waveform-4096-0' });
    this.playerConfiguration.dataSources.push({ 'url': waveformUrl + '?canal=1&format=4096&mid=waveform-4096-1' });
  }

  private updateControlbarConfig(controlName: string) {
    let elementIndex= this.playerConfiguration.pluginsConfiguration["CONTROL_BAR-PLAYER"].data.findIndex((x: any) => x.control == controlName);

    this.playerConfiguration.pluginsConfiguration["CONTROL_BAR-PLAYER"].data.splice(elementIndex, 1);
  }


  public createPlayer(playerId: string,
                      src: string,
                      media_params:any,
                      dynamicTumbnails:string,
                      mediaType:string,
                      waveformUrl:string,
                      dynamicBackwardsSrc:string,
                      media_type:string,
                      customConfig?:Array<string>): HTMLElement {
    this.loadSource();
    if (!this.playerConfiguration || customConfig) {
      this.configurePlayer(src,dynamicBackwardsSrc,dynamicTumbnails,mediaType,undefined,
          undefined,media_params?.tc_offset,undefined,waveformUrl,media_type,customConfig)
    }
    // Create web component
    this.player = document.createElement(AmaliaPlayerService.TAG_PLAYER_TAG);
    this.player.setAttribute('player-id', playerId);
    this.player.setAttribute('id', `ajs-${playerId}`);
    this.player.setAttribute('config', JSON.stringify(this.playerConfiguration));
    this.player.setAttribute('class', `${'timebar'}`);
    // Create control bar
    const controlBar = document.createElement(AmaliaPlayerService.TAG_CONTROL_BAR);
    controlBar.setAttribute('player-id', playerId);
    this.player.appendChild(controlBar);
    //Create histogram
    if (mediaType ==="audio") {
      this.createHistogram(this.player,playerId);
    }

    return this.player;
  }

  public createHistogram(player: HTMLElement,playerId: string): void {
    const histogram = document.createElement(AmaliaPlayerService.TAG_HISTOGRAM);
    histogram.setAttribute('player-id', playerId);
    this.player.appendChild(histogram);
  }

  public createTranscription(container: HTMLElement): void {
    const transcription = document.createElement(AmaliaPlayerService.TAG_TRANSCRIPTION);
    transcription.setAttribute(
      'plugin-configuration',
      JSON.stringify({
        metadataIds: [AmaliaPlayerService.TAG_TRANSCRIPTION],
        data: {
          title: 'Transcription',
          description: 'Audio transcription',
          parseLevel: 1,
          autoScroll: true,
          progressBar: true,
          withSubLocalisations: true,
          key:"Enter",
          label: 'Transcription'
        }
      })
    );
    container.appendChild(transcription);
  }

  public getPlayers(){
    // Pendant le Picture-in-Picture, la div #PLAYER est deplacee dans le document
    // de la fenetre PiP : on l'y cherche en repli pour que la barre d'actions
    // (dernier TC, lecture/pause...) continue de piloter le lecteur.
    this.player = (document.getElementById('PLAYER')
      ?? (globalThis as any).documentPictureInPicture?.window?.document.getElementById('PLAYER')) as HTMLElement;

    if (!this.player) {
      // L'élément #PLAYER peut être absent du DOM de façon transitoire
      // (navigation de route, composant vidéo non encore monté, déplacement
      // dans la fenêtre Picture-in-Picture).
      // Les appelants (callSeek, etc.) gèrent le retour null ; pas de log
      // pour éviter d'inonder la console depuis les setInterval de polling.
      return null;
    }

    const players: any = this.player.getElementsByTagName(AmaliaPlayerService.TAG_PLAYER_TAG);

    if (players.length === 0) {
      return null;
    }
    return players;
  }

  /**
  * Return the current time of the Amalia player
  * @return {number} A float that represents the position of the player in second
  * @example 214.1403 which represent 00:03:34.1403
  */
  public callSeek(): number {
    const players = this.getPlayers()
    if(players){
      return players[0]?.mediaPlayerElement?.getMediaPlayer().getCurrentTime();
    }
    return 0
  }

  /**
   * Return the duration of the current media loaded in the player
   * @default return in seconds
   * @param inMs if true, return the value in milliseconds
   **/
  public getDuration(
    inMs : boolean = true
  ){
    const durationInSecond = this.getPlayers()[0]?.mediaPlayerElement?.getMediaPlayer()?.getDuration()
    return inMs ? durationInSecond * 1000 : durationInSecond
  }


  public updateCurrentTc(tc: number) {
    const players = this.getPlayers()
    players[0].mediaPlayerElement.getMediaPlayer().setCurrentTime(tc);
  }

  public onPause() {
    const players = this.getPlayers()
    players[0].mediaPlayerElement.getMediaPlayer().pause();
  }

  /**
  * Launch amalia player's playback
  */
  public async onPlay() {
    const player = this.getPlayers()?.[0]
    if(player){
      try{
        await player.mediaPlayerElement.getMediaPlayer().play()
      }
      catch (e:any){
      }
    }
  }

  /**
   * Release the player: cancel the readiness timers, tear down the underlying
   * media player / hls instance, and drop the cached element reference. Called
   * by resetPlayer() on unmount so hls buffers and the media element don't leak
   * across tasks.
   */
  public destroy() {
    clearInterval(this.readyInterval)
    clearTimeout(this.readyTimeout)
    try {
      const mediaPlayer = this.mediaPlayerElement?.getMediaPlayer?.()
      mediaPlayer?.pause?.()
      // amalia/hls.js expose a teardown under one of these names depending on version.
      mediaPlayer?.destroy?.()
      mediaPlayer?.dispose?.()
    } catch (e) {
      console.warn('AmaliaPlayerService.destroy failed', e)
    }
    // Remove the amalia web component from its container so its
    // disconnectedCallback runs (the container itself is removed by Vue, but a
    // fast reset may beat the unmount).
    try {
      if (this.playerContainer?.firstChild) {
        this.playerContainer.removeChild(this.playerContainer.firstChild)
      }
    } catch { /* already detached */ }
    this.mediaPlayerElement = null
  }

}
