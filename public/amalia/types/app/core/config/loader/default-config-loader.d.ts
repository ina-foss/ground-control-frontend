import { ConfigData } from '../model/config-data';
import { LoggerInterface } from '../../logger/logger-interface';
import { Loader } from '../../loader/loader';
import { Converter } from '../../converter/converter';
/**
 * Default config loader in charge use params to ConfigData
 */
export declare class DefaultConfigLoader implements Loader<ConfigData> {
    private converter;
    private logger;
    constructor(converter: Converter<ConfigData>, logger: LoggerInterface);
    /**
     * In charge to load config
     * @param params ConfigData
     */
    load(params: any): Promise<ConfigData>;
}
//# sourceMappingURL=default-config-loader.d.ts.map