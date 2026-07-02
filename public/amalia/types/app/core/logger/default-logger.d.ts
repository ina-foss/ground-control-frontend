import { LoggerInterface } from './logger-interface';
import { LoggerLevel } from './logger-level';
/**
 * In charge to outputs a message to the web console
 */
export declare class DefaultLogger implements LoggerInterface {
    namespaces: string;
    private _logLevel;
    private _enabled;
    constructor(namespaces?: string, enabled?: boolean, level?: LoggerLevel);
    status(): boolean;
    logLevel(level: string): void;
    state(state: boolean): void;
    /**
     * Outputs the message to the web console
     * @param level log level
     * @param log log message
     */
    private log;
    debug(msg: string, data?: any): void;
    error(msg: string, data?: any): void;
    fatal(msg: string, data?: any): void;
    info(msg: string, data?: any): void;
    trace(msg: string, data?: any): void;
    warn(msg: string, data?: any): void;
}
//# sourceMappingURL=default-logger.d.ts.map