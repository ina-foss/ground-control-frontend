import { HttpClient } from '@angular/common/http';
import { Metadata } from '../model/metadata';
import { LoggerInterface } from '../../logger/logger-interface';
import { Loader } from '../../loader/loader';
/**
 * Loader dedicated to the wavesurfer-based histogram plugin.
 *
 * Fetches a JSON payload of the form `{posbins, negbins}` from the configured
 * URL and wraps it into a {@link Metadata} block under the well-known id
 * {@link HistogramLoader.METADATA_ID}, so that the histogram plugin can read
 * it from amalia's {@link MetadataManager} like any other metadata.
 *
 * This loader is used by {@link MetadataManager} when a {@link ConfigDataSource}
 * is declared with `plugin === 'histogram'`. It cannot be plugged in via the
 * `dataSource.loader` field because the player configuration is serialized via
 * `JSON.stringify` before being passed to the web component, which would strip
 * any function — hence the in-core registration.
 */
export declare class HistogramLoader implements Loader<Array<Metadata>> {
    /** Well-known metadata id under which the peaks are stored. */
    static readonly METADATA_ID = "histogram-waveform-surfer";
    private readonly httpClient;
    private readonly logger;
    constructor(httpClient: HttpClient, logger: LoggerInterface);
    /**
     * Load the surfer peaks JSON and wrap it into a single {@link Metadata}.
     * @param url     URL of the surfer endpoint.
     * @param headers Optional headers, each entry of the form `'Name: value'`.
     */
    load(url: string, headers: Array<string>): Promise<Array<Metadata>>;
}
//# sourceMappingURL=histogram-loader.d.ts.map