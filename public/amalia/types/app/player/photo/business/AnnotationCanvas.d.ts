export interface AnnotationSettings {
    color: string;
    lineWidth: number;
    fontSize: number;
    fontFamily: string;
}
export interface TextAnnotation {
    x: number;
    y: number;
    text: string;
    color: string;
    fontSize: number;
    fontFamily: string;
}
export interface StrokeAnnotation {
    points: {
        x: number;
        y: number;
    }[];
    color: string;
    lineWidth: number;
}
export default class AnnotationCanvas {
    private _canvas;
    private _ctx;
    private _isDrawing;
    private _lastX;
    private _lastY;
    private _settings;
    private _textAnnotations;
    private _strokeAnnotations;
    private _isTextMode;
    private _isEraseMode;
    private _pendingText;
    private _currentStroke;
    constructor(container: HTMLElement, settings?: Partial<AnnotationSettings>);
    private resizeCanvas;
    private attachEventListeners;
    setColor(color: string): void;
    setLineWidth(width: number): void;
    setFontSize(size: number): void;
    setFontFamily(font: string): void;
    enableDrawMode(): void;
    enableTextMode(): void;
    enableEraseMode(): void;
    disableMode(): void;
    addTextAnnotation(x: number, y: number, text: string): void;
    private redraw;
    clear(): void;
    getCanvas(): HTMLCanvasElement;
    getSnapshot(): string;
    destroy(): void;
}
//# sourceMappingURL=AnnotationCanvas.d.ts.map