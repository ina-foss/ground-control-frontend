import { EventEmitter } from '../utils/event-emitter';
import { PlaybackState } from '../state/playback-state';
/**
 * Sous-ensemble de l'API {@link import('./media-element').MediaElement} piloté par le
 * glissement. Interface structurelle : le contrôleur reste simulable en spec pure.
 */
export interface SeekDragMedia {
    /** Vrai en lecture inversée (source « backwards »). */
    reverseMode: boolean;
    /** Vitesse de lecture (setter de MediaElement). */
    playbackRate: number;
    isPaused(): boolean;
    pauseOnly(): void;
    play(): Promise<void>;
    getCurrentTime(): number;
    getDuration(): number;
    setCurrentTime(value: number): void;
}
/**
 * Glissement du curseur de lecture, indépendant de toute interface : la séquence
 * historiquement portée par les gestionnaires souris de la barre de contrôle (pause,
 * SEEKING, positionnements en direct cadencés, coupe précise à l'atterrissage, SEEKED,
 * reprise). Une instance par {@link import('../media-player-element').MediaPlayerElement},
 * qui en expose les quatre méthodes ; la barre de contrôle en est une cliente parmi d'autres.
 *
 * Les temps sont en secondes, dans le repère de `MediaElement.getCurrentTime()` — la
 * position affichée, y compris en lecture inversée.
 */
export declare class SeekDragController {
    private readonly emitter;
    private readonly media;
    private readonly playback;
    /** Cadence maximale des positionnements en direct pendant le glissement. */
    static readonly LIVE_SEEK_INTERVAL_MS = 150;
    private active;
    /** Vrai dès le premier seekDragTo : distingue le glissement du clic simple. */
    private moved;
    /** Vrai si le geste a mis la lecture en pause : elle est relancée à la fin. */
    private resumeAfterDrag;
    private target;
    /** Lecture simulée image par image en cours (vitesses élevées). */
    private simulatedPlay;
    /** Dernière vitesse annoncée, réelle ou simulée par images. */
    private lastPlaybackRate;
    /** Leading + trailing : la cible est lue au moment du tir, pas capturée à l'appel. */
    private readonly throttledLiveSeek;
    constructor(emitter: EventEmitter, media: () => SeekDragMedia | null | undefined, playback: PlaybackState);
    /** Arme le geste. Ne déplace rien et ne met pas en pause. */
    begin(): void;
    /**
     * Déplace la cible du geste : émet SEEKING, met en pause au premier appel si la lecture
     * était en cours, et positionne le média au plus une fois par
     * {@link LIVE_SEEK_INTERVAL_MS}. Arme le geste s'il ne l'était pas.
     */
    moveTo(time: number): void;
    /**
     * Termine le geste : positionnement exact sur `time` (à défaut la dernière cible, sinon
     * la position courante), SEEKED porteur du pourcentage, reprise de la lecture si le
     * geste l'avait mise en pause. Sans {@link moveTo} préalable, c'est un clic simple :
     * ni pause, ni demande de coupe précise.
     */
    end(time?: number): void;
    /**
     * Abandonne le geste sans positionnement final : le média reste sur le dernier
     * positionnement en direct. SEEKED (sans valeur) clôt l'affichage de la cible, la
     * lecture reprend si le geste l'avait mise en pause.
     */
    cancel(): void;
    /** Remise à zéro silencieuse (démontage du média) : aucun événement, aucune reprise. */
    reset(): void;
    private clearGesture;
    private clamp;
    /** Positionnement pur, sans pause ni reprise : la vitesse est rétablie à la fin du geste. */
    private liveSeek;
    private seekExact;
}
//# sourceMappingURL=seek-drag-controller.d.ts.map