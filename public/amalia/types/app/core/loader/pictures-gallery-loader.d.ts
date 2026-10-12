import { HttpClient } from '@angular/common/http';
import { Loader } from './loader';
import { Metadata } from '../metadata/model/metadata';
import { LoggerInterface } from '../logger/logger-interface';
/**
 * Loader for Pictures Gallery plugin
 * Makes GET requests on metadataUrls to retrieve thumbnail URLs
 */
export declare class PicturesGalleryLoader implements Loader<Array<Metadata>> {
    private readonly httpClient;
    private readonly logger?;
    constructor(httpClient: HttpClient, logger?: LoggerInterface);
    /**
     * Load pictures gallery data
     * @param params { urls: Array<{ metadataUrl: string, photo: any }> } - List of metadata URLs with photo info
     * @param headers optional headers
     */
    load(params: {
        urls: Array<{
            metadataUrl: string;
            photo: any;
        }>;
    }, headers?: Array<string>): Promise<Array<Metadata>>;
    /**
     * Build HTTP headers from string array
     */
    private buildHeaders;
}
//# sourceMappingURL=pictures-gallery-loader.d.ts.map