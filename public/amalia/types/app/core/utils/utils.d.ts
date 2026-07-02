import { Subscription } from "rxjs";
import { PlayerEventType } from "../constant/event-type";
type MapOfRegisteredListenersPerElement = Map<any, Map<string, Array<(...args: any[]) => void>>>;
export declare class Utils {
    static copyToClipBoard(text: any, tooltip?: any, x?: number, y?: number): Promise<void>;
    static isArrayLike: <T>(x: any) => x is ArrayLike<T>;
    private static isFnParam;
    static mapOfRegisteredListenersPerTarget: Map<any, MapOfRegisteredListenersPerElement>;
    private static callFunctionWithParam;
    static waitFor(conditionFn: any, nextActionFn?: any, completeActionFn?: any, intervalStep?: number, timeout?: number, setDataLoadingFn?: any): Subscription;
    static addListener(target: any, elementOnTarget: any, playerEventType: string, funcOnTarget: any): void;
    private static unsubscribeTargetEventListeners;
    private static unsubscribeEventTypeFromElementOnTarget;
    private static unsubscribeAllEventTypesFromElementOnTarget;
    static unsubscribeTargetedElementEventListeners(target: any, elementOnTarget?: any, playerEventType?: PlayerEventType): void;
    static unsubscribeTargetedElementEventListener(target: any, elementOnTarget: any, playerEventType: PlayerEventType, func: any): void;
    static cleanMapsOfListeners(listOfFunctions: ((...args: any[]) => void)[], fn: (...args: any[]) => void, mapOfListeners: Map<string, ((...args: any[]) => void)[]>, playerEventType: PlayerEventType, mapOfListenersPerElement: MapOfRegisteredListenersPerElement, elementOnTarget: any, target: any): void;
    static isInComposedPath(htmlElementId: string, event: any): boolean;
    static getShadowRoot(elementRef: any | undefined): ShadowRoot | undefined;
    static needsToMutePlayerShortcuts(el: Element | null): boolean;
    static eventTargetNeedsToMuteShortcuts(ev: any): boolean;
    static displaySnackBar(msgComponent: any, msgContent: string, severity?: 'error' | 'success' | 'warn' | 'info' | 'contrast' | 'secondary', life?: number): void;
}
export {};
//# sourceMappingURL=utils.d.ts.map