import { EventEmitter } from '../utils/event-emitter';
/**
 * Sous-ensemble de l'API {@link import('../media/media-element').MediaElement} lu par le store.
 * Interface structurelle pour rester découplé (et facilement simulable en spec pure).
 */
export interface PlaybackMediaReader {
    /** Position courante en secondes. */
    getCurrentTime(): number;
    /** Durée du média en secondes. */
    getDuration(): number;
    /** Volume en pourcentage (0-100), cf. MediaElement.getVolume(). */
    getVolume(): number;
    /** Vitesse de lecture courante. */
    getPlaybackRate(): number | null;
}
/**
 * Store de signals de l'état de lecture — framework-free (seuls `signal`/`computed`
 * d'`@angular/core` sont utilisés), **1 instance par {@link import('../media-player-element').MediaPlayerElement}**,
 * ce n'est PAS un service DI.
 *
 * Alimenté depuis l'EventEmitter interne du player (source de vérité de l'API événementielle
 * publique, inchangée). Les émissions arrivent le plus souvent **hors zone Angular** : depuis
 * Angular 18 (stable en 21), le scheduler hybride fait qu'une écriture de signal hors zone
 * programme un `ApplicationRef.tick()` coalescé — en mode zone et zoneless. Les composants
 * peuvent donc consommer `playback.currentTime()` etc. sans `zone.run` ni `markForCheck`.
 *
 * Dédup incluse : les signals notifient via l'égalité par défaut `Object.is`, une écriture
 * de la même valeur (ex. TIME_CHANGE redondant) ne déclenche aucune notification.
 */
export declare class PlaybackState {
    private readonly _currentTime;
    private readonly _duration;
    private readonly _playing;
    private readonly _volume;
    private readonly _muted;
    private readonly _playbackRate;
    private readonly _seekingTime;
    private readonly _fullscreen;
    private readonly _displayState;
    private readonly _seekDragging;
    /** Position courante en secondes (TIME_CHANGE). */
    readonly currentTime: import("@angular/core").Signal<number>;
    /** Durée du média en secondes (DURATION_CHANGE). */
    readonly duration: import("@angular/core").Signal<number>;
    /** Lecture en cours (PLAYING → true, PAUSED/ENDED → false). */
    readonly playing: import("@angular/core").Signal<boolean>;
    /** Volume normalisé 0..1 (VOLUME_CHANGE ; MediaElement.getVolume() renvoie 0-100). */
    readonly volume: import("@angular/core").Signal<number>;
    /** Vrai quand le volume est à 0 (même sémantique que MediaElement.isMute()). */
    readonly muted: import("@angular/core").Signal<boolean>;
    /** Vitesse de lecture (PLAYBACK_RATE_CHANGE). */
    readonly playbackRate: import("@angular/core").Signal<number>;
    /** Cible du seek en cours en secondes, null hors seek (SEEKING/SEEKED). */
    readonly seekingTime: import("@angular/core").Signal<number>;
    /** État plein écran (FULLSCREEN_STATE_CHANGE → document.fullscreenElement). */
    readonly fullscreen: import("@angular/core").Signal<boolean>;
    /** État d'affichage responsive xs/s/sm/m/l (PLAYER_RESIZED → MediaPlayerElement.getDisplayState()). */
    readonly displayState: import("@angular/core").Signal<string>;
    /**
     * Vrai pendant un glissement du curseur de lecture (`MediaPlayerElement.beginSeekDrag()`
     * → `endSeekDrag()` / `cancelSeekDrag()`), qu'il vienne de la barre de contrôle ou d'un
     * autre appelant.
     */
    readonly seekDragging: import("@angular/core").Signal<boolean>;
    /**
     * Temps à afficher : pendant un drag de la barre de progression, la cible du seek
     * prime sur la position réelle du média.
     */
    readonly displayTime: import("@angular/core").Signal<number>;
    /** Progression 0-100 basée sur {@link displayTime} ; 0 tant que la durée est inconnue. */
    readonly progressPercent: import("@angular/core").Signal<number>;
    private connected;
    /**
     * Écrit par le {@link import('../media/seek-drag-controller').SeekDragController}, seul
     * à connaître le début et la fin d'un glissement (aucun événement ne les porte).
     */
    setSeekDragging(value: boolean): void;
    /**
     * Abonne le store aux événements du player. **Idempotent** : les appels suivants sont
     * ignorés — un MediaPlayerElement recyclé (detach/reattach du même player-id) repasse
     * par `setMediaPlayer()` mais ne doit pas s'abonner deux fois. Aucune désinscription
     * n'est nécessaire : l'emitter et ce store ont exactement la même durée de vie que le
     * MediaPlayerElement qui les possède.
     *
     * @param emitter EventEmitter interne du player (src/app/core/utils/event-emitter.ts).
     * @param media Accesseur paresseux vers le MediaElement courant (peut être null tant
     *   qu'aucun média n'est attaché ; ré-évalué à chaque événement, donc insensible aux
     *   re-créations de MediaElement lors d'un re-init).
     * @param displayState Accesseur optionnel vers `MediaPlayerElement.getDisplayState()`.
     */
    connect(emitter: EventEmitter, media: () => PlaybackMediaReader | null | undefined, displayState?: () => string): void;
}
//# sourceMappingURL=playback-state.d.ts.map