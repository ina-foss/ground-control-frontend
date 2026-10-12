/**
 * EventEmitter minimal compatible avec l'API Node utilisée par le player
 * (on / off / addListener / removeListener / emit / setMaxListeners).
 *
 * Remplace `import { EventEmitter } from 'events'` : le builder esbuild
 * (@angular/build:application) ne résout pas les builtins Node pour le
 * navigateur, et le player n'a besoin que de ce sous-ensemble.
 *
 * Sémantique Node conservée :
 * - les listeners d'un événement sont appelés dans l'ordre d'inscription ;
 * - `emit` itère sur une copie de la liste (un off pendant l'émission ne
 *   décale pas l'itération en cours) ;
 * - les doublons sont autorisés ; `off` ne retire que la première occurrence.
 */
export declare class EventEmitter {
    private readonly listenersByEvent;
    private maxListeners;
    on(eventType: string | symbol, listener: (...args: any[]) => void): this;
    addListener(eventType: string | symbol, listener: (...args: any[]) => void): this;
    off(eventType: string | symbol, listener: (...args: any[]) => void): this;
    removeListener(eventType: string | symbol, listener: (...args: any[]) => void): this;
    removeAllListeners(eventType?: string | symbol): this;
    emit(eventType: string | symbol, ...args: any[]): boolean;
    listenerCount(eventType: string | symbol): number;
    /**
     * Compat API Node : le plafond n'est pas contraignant ici (pas de warning
     * MaxListenersExceededWarning côté navigateur), la valeur est conservée
     * pour les appelants existants.
     */
    setMaxListeners(max: number): this;
    getMaxListeners(): number;
}
//# sourceMappingURL=event-emitter.d.ts.map