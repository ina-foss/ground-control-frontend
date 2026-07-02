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