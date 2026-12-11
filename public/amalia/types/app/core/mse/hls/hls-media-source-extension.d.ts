import { MediaSourceExtension } from '../media-source-extension';
import Hls from 'hls.js';
import { PlayerConfigData } from '../../config/model/player-config-data';
import { EventEmitter } from '../../utils/event-emitter';
import { LoggerInterface } from '../../logger/logger-interface';
import { C2PAConfig, C2paHlsBridge, C2paManifestHelper } from '../../utils/hls-c2pa-bridge';
/**
 * In  charge to handle HSL Media extension
 */
export declare class HLSMediaSourceExtension implements MediaSourceExtension {
    private static DEFAULT_HEADER_BASE64;
    reverseMode: boolean;
    private currentTime;
    private duration;
    private mainMediaSrc;
    private backwardsMediaSrc;
    config: PlayerConfigData;
    private logger;
    readonly mediaElement: HTMLVideoElement;
    private readonly eventEmitter;
    private hlsPlayer;
    private c2paBridge;
    private c2paEnabled;
    constructor(mediaElement: HTMLVideoElement, eventEmitter: EventEmitter, config: PlayerConfigData, logger: LoggerInterface);
    mediaType: 'AUDIO' | 'VIDEO' | 'PICTURE';
    /**
     * Is valid url
     * @param value url
     * @return true is url
     */
    static isUrl(value: string): boolean;
    /**
     * Return media source
     */
    getSrc(): string | MediaStream | MediaSource | Blob | null;
    /**
     * Invoked to set hls source
     * When you set not valid url, we add default base 64 header
     * @param config media source configuration
     */
    setSrc(config: PlayerConfigData): void;
    handleManifestParsed(_: any, data: any): void;
    getBackwardsSrc(): string | MediaStream | MediaSource | Blob | null;
    switchToMainSrc(): Promise<void>;
    switchToBackwardsSrc(): Promise<void>;
    /**
     * Media source
     * @param src media source
     */
    private switchSrc;
    destroy(): void;
    /**
     * Invoked when error events
     */
    handleError(event: any): void;
    /**
     * Invoked on channel change
     * @param event channel
     */
    private handleAudioChannelChange;
    /**
     * Invoked on accurate-seek toggle — armed by the control bar at slide-mode mouseup only
     * (the drag's live seeks stay on normal fragments), consumed one-shot by
     * CustomFragmentLoader on the landing fragment.
     * @param enabled true while the next fragment must carry accurate_seek=1
     */
    private handleAccurateSeekChange;
    getConfig(): import("hls.js").HlsConfig;
    setMaxBufferLengthConfig(value: any): void;
    /**
     * Enable C2PA validation for HLS streams
     * @param c2paConfig Optional C2PA configuration
     */
    enableC2PA(c2paConfig?: C2PAConfig): void;
    /**
     * Disable C2PA validation
     */
    disableC2PA(): void;
    /**
     * Check if C2PA validation is enabled
     */
    isC2PAEnabled(): boolean;
    /**
     * Check if C2PA runtime is ready
     */
    isC2PAReady(): boolean;
    /**
     * Get C2PA metadata for a specific timecode
     * @param timeCode The timecode in seconds
     * @returns C2paManifestHelper or null if not found
     */
    getC2PAMetaByTimeCode(timeCode: number): C2paManifestHelper | null;
    /**
     * Get the C2PA bridge instance for advanced usage
     */
    getC2PABridge(): C2paHlsBridge | null;
    /**
     * Get the underlying HLS.js instance
     */
    getHlsPlayer(): Hls;
}
//# sourceMappingURL=hls-media-source-extension.d.ts.map