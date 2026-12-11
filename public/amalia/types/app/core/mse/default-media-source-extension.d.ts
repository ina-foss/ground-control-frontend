import { MediaSourceExtension } from './media-source-extension';
import { PlayerConfigData } from '../config/model/player-config-data';
import { EventEmitter } from '../utils/event-emitter';
import { LoggerInterface } from '../logger/logger-interface';
/**
 * In  charge to handle default media sources (Supported by browsers)
 */
export declare class DefaultMediaSourceExtension implements MediaSourceExtension {
    private mediaSrc;
    private backwardsMediaSrc;
    mainSource: HTMLSourceElement;
    private config;
    private logger;
    private readonly eventEmitter;
    private readonly mediaElement;
    constructor(mediaElement: HTMLVideoElement, eventEmitter: EventEmitter, config: PlayerConfigData, logger: LoggerInterface);
    mediaType: 'AUDIO' | 'VIDEO';
    getSrc(): string;
    getBackwardsSrc(): string | null;
    setSrc(config: PlayerConfigData): void;
    switchToMainSrc(): Promise<void>;
    switchToBackwardsSrc(): Promise<void>;
    destroy(): void;
    handleError(event: any): void;
    getConfig(): PlayerConfigData;
    setMaxBufferLengthConfig(): any;
}
//# sourceMappingURL=default-media-source-extension.d.ts.map