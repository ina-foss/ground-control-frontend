import Cropper from 'cropperjs';
import { AmaliaPlayerCropperWrapperSettings, AmaliaPlayerImageData } from "./AmaliaPlayerSettings";
export default class CropperWrapper {
    private _zoomLevel;
    private readonly _cropper;
    private readonly _image;
    private readonly _settings;
    private readonly _zoomHandlerRef;
    private _isReady;
    static readonly events: any;
    constructor(settings: AmaliaPlayerCropperWrapperSettings);
    private zoomHandler;
    addEventListener(eventName: string, callback: any): this;
    private triggerEvent;
    destroy(): void;
    rotate(degree: number): void;
    flipHorizontally(): void;
    flipVertically(): void;
    zoom(zoomLevel?: number): void;
    center(): void;
    getZoomLevel(): number;
    fitToOrignalSize(): number;
    fitToCanvas(): number;
    getImageData(): AmaliaPlayerImageData;
    enableCropMode(): void;
    disableCropMode(): void;
    getCroppedCanvas(options?: Cropper.GetCroppedCanvasOptions): HTMLCanvasElement;
}
//# sourceMappingURL=CropperWrapper.d.ts.map