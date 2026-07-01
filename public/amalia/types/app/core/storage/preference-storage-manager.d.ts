import { DefaultLogger } from '../logger/default-logger';
/**
 * In charge to handle storage
 */
export declare class PreferenceStorageManager {
    logger: DefaultLogger;
    /**
     * Local storage data
     */
    data: any;
    /**
     * Storage name
     */
    private readonly storageNamespace;
    /**
     * Init this class preference storage manager with namespace default namespace is `ina.amalia.player`
     */
    constructor(storageNamespace?: string);
    /**
     * Initialize local storage data
     * @method initialize
     */
    initializeStorage(): void;
    /**
     * Update local storage data
     * @method initialize
     */
    updateDataStorage(): void;
    /**
     * Method check if has key
     * @method hasItem
     * @param  key control key
     */
    hasItem(key: string): boolean;
    /**
     * Return key data
     * @param  key get key
     */
    getItem(key: string): string;
    /**
     * Set item with key and value
     * @param  key set key
     * @param  value set value
     */
    setItem(key: string, value: string): boolean;
    /**
     * Remove item with key
     * @param  key remove key
     */
    removeItem(key: string): boolean;
    /**
     * Clear all data
     */
    clear(): void;
}
//# sourceMappingURL=preference-storage-manager.d.ts.map