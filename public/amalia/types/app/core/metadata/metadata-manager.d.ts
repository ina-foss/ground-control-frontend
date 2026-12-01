import { Metadata } from './model/metadata';
import { ConfigurationManager } from '../config/configuration-manager';
import { LoggerInterface } from '../logger/logger-interface';
import { Loader } from '../loader/loader';
import { TranscriptionLocalisation } from './model/transcription-localisation';
import { Histogram } from './model/histogram';
import { TimelineLocalisation } from './model/timeline-localisation';
import { AnnotationLocalisation } from "./model/annotation-localisation";
/**
 * In charge to handle metadata
 */
export declare class MetadataManager {
    private logger;
    private configurationManager;
    private listOfMetadata;
    private readonly defaultLoader;
    /**
     * Dedicated loader used when a {@link ConfigDataSource} declares
     * `plugin === 'histogram'`. Built in-core so it survives the player config
     * serialisation (functions cannot be passed via the `config` HTML attribute).
     */
    private readonly histogramLoader;
    static AUTHORIZATION_HEADER: string;
    constructor(configurationManager: ConfigurationManager, defaultLoader: Loader<Array<Metadata>>, logger: LoggerInterface, histogramLoader?: Loader<Array<Metadata>>);
    /**
     * In charge to load data source
     */
    init(): Promise<void>;
    /**
     * Pour les plugins qui ont besoin de recharger (re-fetcher) leurs métadonnées,
     * il est nécessaire de renouveller le token d'authorization.
     * @param token Authorization Bearer
     */
    refreshDataSourceHeaders(token: any): void;
    /**
     * Cette fonction charge les métadonnées pour un plugin en particulier.</br>
     * Elle est utilisée quand le mode loadMetadataOnDemand est activé cad lors du chargement des métadonnées à la demande.
     * @param plugin ce paramètre correspond au nom du plugin
     */
    loadDataSourceForPlugin(plugin: string): Promise<any>;
    /**
     * Charge toutes les sources pictures-gallery ensemble : un GET par vignette,
     * agrégées en une unique Metadata 'pictures-gallery-metadata'. Une vignette en
     * échec est ignorée (catchError du loader) — jamais de reject global.
     */
    private loadPicturesGalleryDataSources;
    /**
     * Get Metadata block
     * @param metadataId metadata id
     * @throws AmaliaException
     */
    getMetadata(metadataId: string): Metadata;
    /**
     * hasMetadataKey
     * @param metadataId metadata id
     */
    hasMetadataKey(metadataId: string): boolean;
    /**
     * Return list of metadata By Id
     * @param metadataType  type of metadata
     * @returns listOfMetadataById
     */
    getMetadataByType(metadataType: string): Array<Metadata>;
    /**
     * Add Metadata block
     * @param metadata metadata
     * @throws AmaliaException
     */
    addMetadata(metadata: Metadata): void;
    /**
     * Remove Metadata block by metadata id
     * @param metadata metadata
     * @throws AmaliaException
     */
    removeMetadata(metadata: Metadata): void;
    /**
     * Return transcription metadata
     * @param metadataId metadata
     * @param parseLevel parse level default 1
     * @param withSubLocalisations sub localisation default false
     */
    getTranscriptionLocalisations(metadataId: string, parseLevel?: number, withSubLocalisations?: boolean): Array<TranscriptionLocalisation> | null;
    /**
     * Return annotation metadata
     * @param metadataId metadata
     * @param fps images par seconde pour lire les timecodes `HH:MM:SS:FF` au cadre près (PXA-933)
     */
    getAnnotationLocalisations(metadataId: string, fps?: number): Array<AnnotationLocalisation> | null;
    /**
     * Get timeline metadata block
     * @throws AmaliaException
     * @param metadata
     */
    getTimelineLocalisations(metadata: Metadata): Array<TimelineLocalisation>;
    /**
     * Return all parsed histogram
     * @param metadataIds ids
     */
    getHistograms(metadataIds: Array<string>): Histogram[];
    /**
     * In charge to load data
     * @param loadData ConfigDataSource
     * @param completed
     * @param reject
     */
    private loadDataSource;
    /**
     * Called on metadata loaded
     * @param listOfMetadata list of metadata
     * @param completed
     */
    private onMetadataLoaded;
    /**
     * Error to load data
     * @param url error to local url
     * @param completed promise resolve function
     */
    private errorToLoadMetadata;
}
//# sourceMappingURL=metadata-manager.d.ts.map