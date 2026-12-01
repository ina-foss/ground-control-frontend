export declare class FormatUtils {
    /**
     * Method in charge to format time
     * @method formatTime
     * @param seconds seconds
     * @param format Format specifier h/m/s/f/ms/mms
     * @param defaultFps frames per second
     * @return return format time
     */
    static formatTime(seconds: number, format?: 'h' | 'm' | 's' | 'minutes' | 'f' | 'ms' | 'mms' | 'hours' | 'seconds', defaultFps?: number): string;
    /** Timecode à l'image `HH:MM:SS:FF` (4 champs) — les autres formes passent par convertTcToSeconds. */
    private static readonly FRAMES_TC;
    /**
     * Convertit un timecode de métadonnée en secondes : `HH:MM:SS:FF` au cadre près (segments et
     * extraits utilisateur du backend dossier), `HH:MM:SS` / `HH:MM:SS.mmm` via convertTcToSeconds,
     * nombre tel quel. null si illisible. convertTcToSeconds ignore le 4e champ, d'où ce parseur
     * dédié (PXA-933 ; auparavant `parseExtractTimecode` de user-extracts.ts).
     */
    static parseTimecode(tc: unknown, fps?: number): number | null;
    static convertTcToSeconds(tc: string): number;
    static convertFormattedTcToSeconds(tc: string, format?: 's' | 'f', defaultFps?: number): number;
    /**
     *  Formatting a string in java is using
     * @param str A format string
     * @param val Arguments referenced by the format specifiers in the format string
     */
    static formatString(str: string, ...val: string[]): string;
}
//# sourceMappingURL=format-utils.d.ts.map