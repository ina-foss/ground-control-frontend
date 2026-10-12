import type { HlsConfig } from "hls.js";
export interface PlayerConfigData {
    src: string | MediaStream | MediaSource | Blob | null;
    backwardsSrc?: string | MediaStream | MediaSource | Blob | null;
    poster?: string;
    posterBackground?: "amalia-player-bg-color1" | "amalia-primary-color" | "amalia-secondary-color";
    autoplay?: boolean;
    /**
     * Conserve la vitesse de lecture courante à la pause (bouton play/pause, espace, clic vidéo, vitesse 0…).
     * Par défaut `false` : la pause ramène la vitesse à 1x (comportement historique).
     * En mode reverse (vitesse négative), la pause ramène toujours à 1x, quelle que soit l'option.
     */
    keepPlaybackRateOnPause?: boolean;
    duration?: number;
    defaultVolume?: number;
    crossOrigin?: string;
    data?: any;
    framerate?: number;
    hls?: {
        enable: boolean;
        config?: HlsConfig;
    };
    mpegDash?: {
        enable: boolean;
        config?: any;
    };
    ratio?: "16:9" | "4:3";
    media?: "AUDIO" | "VIDEO" | "PICTURE";
    zoomStep?: number;
    zoomSteps?: number[];
    zoomMax?: number;
    zoomMin?: number;
    magnifyValue?: number;
    magnifyMaxValue?: number;
    noTopbar?: boolean;
    noToolbar?: boolean;
    showGallery?: boolean;
}
//# sourceMappingURL=player-config-data.d.ts.map