import { HttpClient } from '@angular/common/http';
import { Metadata } from '../model/metadata';
import { LoggerInterface } from '../../logger/logger-interface';
import { Loader } from '../../loader/loader';
import { Converter } from '../../converter/converter';
/**
 * In charge to load http resource
 */
export declare class DefaultMetadataLoader implements Loader<Array<Metadata>> {
    private readonly httpClient;
    private readonly logger;
    private readonly converter;
    constructor(httpClient: HttpClient, converter: Converter<Metadata>, logger: LoggerInterface);
    /**
     * Get the HttpClient instance
     */
    getHttpClient(): HttpClient;
    /**
     * In charge to load metadata
     * @param url for load metadata
     */
    load(url: string, headers: Array<string>): Promise<Array<Metadata>>;
    /**
     * In charge to convert metadata
     * @param data convert metadata
     */
    private mapResponse;
}
//# sourceMappingURL=default-metadata-loader.d.ts.map