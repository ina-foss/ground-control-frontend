import { ConfigurationManager } from './config/configuration-manager';
import { PlayerState } from './constant/player-state';
import { MetadataManager } from './metadata/metadata-manager';
import { Loader } from './loader/loader';
import { Metadata } from './metadata/model/metadata';
import { ConfigData } from './config/model/config-data';
import { PluginConfigData } from './config/model/plugin-config-data';
import { MediaElement } from './media/media-element';
import { EventEmitter } from './utils/event-emitter';
import { PlaybackState } from './state/playback-state';
import { PreferenceStorageManager } from './storage/preference-storage-manager';
import AmaliaPlayer from '../player/photo/components/AmaliaPlayer';
import { AmaliaPlayerSettings } from '../player/photo/business/AmaliaPlayerSettings';
/**
 * In charge to create player
 */
export declare class MediaPlayerElement {
    private static pictureHostCounter;
    configurationManager: ConfigurationManager;
    _metadataManager: MetadataManager;
    defaultLoader: Loader<Array<Metadata>>;
    private state;
    private mediaPlayer;
    private picturePlayer;
    private _lastPictureZoomLevel;
    private _picturePlayerResizeHandler;
    private _picturePlayerHostResizeObserver;
    private _picturePlayerHostResizeRaf;
    private _picturePlayerHost;
    private _picturePlayerLayoutTimeout;
    private readonly _preferenceStorageManager;
    private readonly logger;
    private readonly _eventEmitter;
    /**
     * Store de signals de l'état de lecture (phase 6 du plan perf) : alimenté hors zone
     * depuis l'EventEmitter interne, consommé progressivement par les plugins via
     * `playback.currentTime()` etc. Une instance par MediaPlayerElement, connectée une
     * seule fois par vie de l'instance dans {@link setMediaPlayer}.
     */
    readonly playback: PlaybackState;
    /** Glissement du curseur de lecture : voir {@link beginSeekDrag}. */
    private readonly seekDrag;
    isMetadataLoaded: boolean;
    width: number;
    constructor();
    get preferenceStorageManager(): PreferenceStorageManager;
    /**
     * Selected aspectRatio
     */
    _aspectRatio: '16:9' | '4:3';
    get aspectRatio(): "16:9" | "4:3";
    set aspectRatio(value: '16:9' | '4:3');
    get eventEmitter(): EventEmitter;
    /**
     * Return media player state
     */
    getState(): PlayerState;
    get metadataManager(): MetadataManager;
    set metadataManager(value: MetadataManager);
    /**
     * In  charge to init config
     * @param config           param
     * @param defaultLoader    default loader
     * @param configLoader     configuration loader when empty we use default configuration loader
     * @param histogramLoader  optional loader used for `dataSources` whose `plugin === 'histogram'`
     */
    init(config: object, defaultLoader?: Loader<Array<Metadata>>, configLoader?: Loader<ConfigData>, histogramLoader?: Loader<Array<Metadata>>): Promise<PlayerState>;
    /**
     * Return configuration
     */
    getConfiguration(): ConfigData;
    /**
     * Return configuration
     */
    getPluginConfiguration(pluginName: string): PluginConfigData<any>;
    /**
     * Set media element
     */
    setMediaPlayer(mediaPlayer: HTMLVideoElement): void;
    /**
     * Return media source
     */
    getMediaPlayer(): MediaElement;
    /**
     * Commence un glissement du curseur de lecture, comme l'appui sur la barre de
     * progression : arme le geste sans rien déplacer. À faire suivre de {@link seekDragTo}
     * puis de {@link endSeekDrag} (ou {@link cancelSeekDrag}). `playback.seekDragging` vaut
     * vrai pendant le geste. Sans effet en mode image.
     */
    beginSeekDrag(): void;
    /**
     * Déplace la cible du glissement. Émet `SEEKING` avec le temps visé (image de
     * prévisualisation, `playback.seekingTime`), met la lecture en pause au premier appel
     * si elle était en cours, et positionne le média au plus une fois toutes les 150 ms.
     * Arme le geste si {@link beginSeekDrag} n'a pas été appelé.
     *
     * @param time temps visé en secondes, dans le repère de `getMediaPlayer().getCurrentTime()`
     */
    seekDragTo(time: number): void;
    /**
     * Termine le glissement, comme le relâchement de la souris : positionnement exact
     * (avec coupe précise HLS après un vrai glissement), `SEEKED` porteur de la position en
     * pourcentage, reprise de la lecture si le geste l'avait mise en pause. Appelé juste
     * après {@link beginSeekDrag}, sans {@link seekDragTo}, il équivaut à un clic sur la barre.
     *
     * @param time position finale en secondes ; par défaut la dernière cible de
     *   {@link seekDragTo}, sinon la position courante
     */
    endSeekDrag(time?: number): void;
    /**
     * Abandonne le glissement sans positionnement final : le média reste là où le dernier
     * positionnement en direct l'a laissé, `SEEKED` est émis sans valeur et la lecture
     * reprend si le geste l'avait mise en pause.
     */
    cancelSeekDrag(): void;
    /**
     * Set picture element. Mirrors {@link setMediaPlayer} for `media === 'PICTURE'`
     * configurations: instead of wrapping a `<video>` into a {@link MediaElement},
     * we instantiate an {@link AmaliaPlayer} on the provided host element.
     *
     * @param host DOM element that will host the picture player (typically `#photoHost`).
     * @param settings AmaliaPlayer settings (gallery, toolbar, zoom, etc.).
     */
    setPicturePlayer(host: HTMLElement, settings: AmaliaPlayerSettings): void;
    /**
     * Return picture player instance (only set when `media === 'PICTURE'`).
     */
    getPicturePlayer(): AmaliaPlayer;
    selectPictureImage(imageSrc: string, imageName?: string): void;
    private getPictureHostSize;
    private applyPicturePlayerLayoutFromHost;
    /** Delays (ms, relative to the previous attempt) for the layout-refresh retries below.
     *  A single 200ms fallback was sometimes not enough for the host container to settle to
     *  its final size on a slow network/machine (image still downloading, surrounding grid
     *  layout still reflowing) — when that single attempt also measured too early, nothing
     *  else corrected the control bar's layout for the rest of the session, so the user had
     *  to reload the page. Several staggered attempts give the layout more chances to
     *  self-correct without a reload. */
    private static readonly PICTURE_LAYOUT_RETRY_DELAYS_MS;
    private schedulePicturePlayerLayoutRefresh;
    private generatePictureHostId;
    /**
     * In charge to toggle fullscreen mode
     * @param element to put in fullscreen
     */
    toggleFullscreen(element: HTMLElement): void;
    /**
     * In charge to load configuration
     * @param config configuration parameter
     */
    loadConfiguration(config: string | object): Promise<void>;
    /**
     * In charge to load data sources
     */
    private loadDataSources;
    handleMetadataLoaded(): void;
    /**
     * In charge to load data sources
     */
    private setMediaSource;
    /**
     * Return thumbnail base url
     * @param tc time code
     */
    getThumbnailUrl(tc: number, onHover?: boolean): string;
    /**
     * Set mediaPlayer width for responsive grid
     */
    setMediaPlayerWidth(width: any): void;
    /**
     * Return displayState (s/m/l)
     */
    getDisplayState(): string;
    unsubscribeListeners(): void;
}
//# sourceMappingURL=media-player-element.d.ts.map