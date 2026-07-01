import { AmaliaPlayerButtonSettings } from "../business/AmaliaPlayerSettings";
export default abstract class BaseHtmlElement {
    protected dom: HTMLElement;
    protected settings: AmaliaPlayerButtonSettings;
    private _tooltip;
    protected constructor(settings?: AmaliaPlayerButtonSettings);
    protected addTooltip(str: string): void;
    private positionTooltip;
    addClass(className: string, element?: HTMLElement): this;
    removeClass(className: string, element?: HTMLElement): this;
    removeEventListener(event: any, callback: any): this;
    addEventListener(event: any, callback: any): this;
    getOffsetWidth(): number;
    getOffsetHeight(): number;
    getDom(): HTMLElement;
    getTextContent(selector?: string): string;
    setTextContent(str: string, selector?: string): void;
    hide(): void;
    show(): void;
    removeFromDom(): void;
}
//# sourceMappingURL=BaseHtmlElement.d.ts.map