import { EventEmitter } from '../utils/event-emitter';
import { PlayerEventType } from '../constant/event-type';
import { MediaSourceExtension } from '../mse/media-source-extension';
import { PlayerConfigData } from '../config/model/player-config-data';
/**
 * Media element
 */
export declare class MediaElement {
    static DEFAULT_FRAMERATE: number;
    private readonly mediaElement;
    private readonly eventEmitter;
    private readonly logger;
    mse: MediaSourceExtension;
    volumeLeft: number;
    volumeRight: number;
    /**
     * Selected audio channel
     */
    _audioChannel: number;
    _playbackRate: number;
    /**
     * Video framerate used for foreword and backward
     */
    private _framerate;
    /**
     * Conserve la vitesse de lecture à la pause (option `player.keepPlaybackRateOnPause`, défaut false = retour à 1x)
     */
    private _keepPlaybackRateOnPause;
    /**
     * Media poster
     */
    private _poster;
    /**
     * To handle merge channel state
     */
    _withMergeVolume: boolean;
    audioContext: AudioContext;
    audioContextSplitter: any;
    panLeft: GainNode;
    panRight: GainNode;
    stereoNode: PannerNode;
    /**
     * play a video backwards
     */
    reverseMode: boolean;
    private intervalRewind;
    private switched;
    /**
     * Player initalized
     */
    private initialized;
    /**
     * Default buffersize hls player
     */
    private defaultBufferSize;
    /**
     * Force show button play when video is paused (handle playbackrate change by images)
     */
    private force;
    /**
     * Init media element for handle html video element
     * @param mediaElement html video element
     * @param eventEmitter event emitter
     */
    constructor(mediaElement: HTMLVideoElement, eventEmitter: EventEmitter);
    /**
     * Init log level
     * @param logEnable true for enable log
     * @param logLevel log level
     */
    initLoggerState(logEnable: boolean, logLevel: string): void;
    get audioChannel(): number;
    set audioChannel(value: number);
    set playbackRate(value: number);
    get withMergeVolume(): boolean;
    set withMergeVolume(value: boolean);
    get framerate(): number;
    set framerate(value: number);
    get keepPlaybackRateOnPause(): boolean;
    set keepPlaybackRateOnPause(value: boolean);
    get poster(): string;
    set poster(value: string);
    play(): Promise<void>;
    /**
     * Invoked for paused player.
     * Sans `keepPlaybackRateOnPause`, la vitesse est ramenée à 1x. En mode reverse, le retour à 1x est
     * toujours appliqué : c'est lui qui coupe l'intervalle de rembobinage et rebascule sur la source principale.
     */
    pause(ignore?: any): void;
    /**
     * Invoked to pause the player without setting back the frame rate
     */
    pauseOnly(): void;
    stop(): void;
    /**
     * Invoked to set mute state
     */
    mute(): void;
    /**
     * Invoked to set unmute state
     */
    unmute(): void;
    /**
     * Invoked to set media source and autoplay, by default
     * @param config PlayerConfigData
     */
    setSrc(config: PlayerConfigData): void;
    /**
     * Returns the player's current volume, an integer between 0 and 100. Note that getVolume()
     * will return the volume even if the player is muted.
     */
    getVolume(side?: 'r' | 'l'): number;
    /**
     * Sets the volume. Accepts an integer between 0 and 100.
     */
    setVolume(volumePercent: number, volumeSide?: string): void;
    setVolumeSideValues(volumePercent: number, volumeSide?: string): void;
    setReverseMode(value: boolean): void;
    /**
     * Return current position in seconds
     */
    getCurrentTime(): number;
    /**
     * Set seek position in seconds
     */
    setCurrentTime(value: number): void;
    /**
     * Return playback rate
     * @returns the current playback speed of the audio/video.
     */
    getPlaybackRate(): number | null;
    /**
     * Set playback rate
     * @param speed the current playback speed of the audio/video.
     * @returns the current playback speed of the audio/video.
     */
    private setPlaybackRate;
    private setNegativePlaybackrate;
    private setRewindInterval;
    private setPositivePlaybackrate;
    /**
     * Return true if media is paused
     * @return boolean true is paused
     */
    isPaused(): boolean;
    /**
     * Borne un timecode de navigation par frames sur [0, duration - 1/framerate] :
     * les sauts (±5s/±10s, pas-à-pas) ne doivent jamais atterrir exactement à duration —
     * cela déclencherait l'état ended (arrêt de lecture) en pleine navigation rapide.
     * seekToEnd, lui, garde le droit d'aller à duration.
     */
    private clampToLastFrame;
    /**
     * In charge to move next number of frame
     * @param nbFrames number of frame
     */
    moveNextFrame(nbFrames?: number): void;
    /**
     * In charge to move prev number of frame
     * @param nbFrames number of frame
     */
    movePrevFrame(nbFrames?: number): void;
    /**
     * Return media duration with tc offset
     * @return return duration
     */
    getDuration(): number;
    /**
     * Set current time to the beginning of the file
     * @method seekToBegin
     * @return number current time
     */
    seekToBegin(): void;
    /**
     * Set current time to the end of the file
     * @return number current time
     */
    seekToEnd(): void;
    /**
     * Return true if is mute
     * @method isMute
     * @event ina.player.PlayerEventType.UN_MUTE
     */
    isMute(): boolean;
    /**
     * Return player instance
     */
    muteUnmute(): void;
    /**
     * In charge to capture image
     * @return image base 64
     */
    captureImage(scale: number): string;
    /**
     * Play if paused, if paused play
     */
    playPause(): void;
    /**
     * In charge to init player events
     */
    private initPlayerEvents;
    /**
     * Simulate play on playback change by images
     */
    private simulatePlay;
    /**
     * Invoked when first frame of the media has finished loading.
     */
    private handleLoadstart;
    /**
     * Invoked when Playback has begun.
     */
    private handlePlay;
    /**
     * Invoked when Playback has been paused.
     */
    private handlePause;
    /**
     * Invoked when playback has stopped because the end of the media was reached.
     */
    private handleEnd;
    /**
     * Invoked when the duration attribute has been updated.
     */
    private handleDurationchange;
    /**
     * The time indicated by the currentTime attribute has been updated.
     */
    private handleTimeupdate;
    /**
     * Invoked when a seek operation completed.
     */
    private handleSeeked;
    /**
     * Invoked when the volume has changed.
     */
    private handleVolumeChange;
    /**
     * Invoked when the fullscreen state changed.
     */
    private handleFullscreenChange;
    /**
     * Invoked when  The volume has changed.
     */
    private handleWaiting;
    /**
     * Invoked when player resized
     */
    private handleResize;
    /**
     * Return current image
     * @param scale max 1=> 100%
     */
    private getCurrentImage;
    /**
     * In charge to init audio chanel merger
     */
    initAudioChannelMerger(data: any): void;
    /**
     * Set Audio Nodes
     */
    private setupAudioNodes;
    addListener(element: any, playerEventType: PlayerEventType, func: any): void;
    unsubscribeListeners(): void;
}
//# sourceMappingURL=media-element.d.ts.map