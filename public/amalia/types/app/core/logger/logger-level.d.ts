export declare enum LoggerLevel {
    Trace = 0,
    Debug = 1,
    Info = 2,
    Warn = 3,
    Error = 4,
    Fatal = 5
}
export declare namespace LoggerLevel {
    /**
     * Returns LogLevel based on string representation
     * @param val Value
     * @return Error is thrown if invalid.
     */
    function fromString(val: string): LoggerLevel;
    /**
     * Returns LogLevel based on string representation
     * @param val Value
     * @returns Error is thrown if invalid.
     */
    function valToString(val: LoggerLevel): string;
}
//# sourceMappingURL=logger-level.d.ts.map