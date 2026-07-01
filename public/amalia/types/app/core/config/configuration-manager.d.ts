/**
 * In charge handler amalia configuration
 */
import { ConfigData } from './model/config-data';
import { PluginConfigData } from './model/plugin-config-data';
import { LoggerInterface } from '../logger/logger-interface';
import { Loader } from '../loader/loader';
/**
 * In charge to handle amalia configuration
 */
export declare class ConfigurationManager {
    configData: ConfigData;
    private loader;
    private logger;
    constructor(loader: Loader<ConfigData>, logger: LoggerInterface);
    /**
     * In charge to load configuration
     * @param params load configuration params
     */
    load(params: any): Promise<boolean>;
    /**
     * @return return configuration parameter
     */
    getCoreConfig(): ConfigData;
    /**
     * In charge to add plugin configuration
     * @param name plugin name
     * @param config plugin configuration
     */
    addPluginConfiguration(name: string, config: PluginConfigData<any>): void;
    /**
     * In charge to return plugin configuration
     * @param name plugin name
     * @throws AmaliaException if plugin don't contain config
     */
    getPluginConfiguration(name: string): PluginConfigData<any>;
}
//# sourceMappingURL=configuration-manager.d.ts.map