export declare class PlayerErrorCode {
    static ACCESS_DENIED: number;
    static MEDIA_FILE_NOT_FOUND: number;
    static CUSTOM_ERROR: number;
    static EXCEPTION: number;
    static HTTP_ERROR: number;
    static METADATA_HTTP_LOAD_ERROR: number;
    static ERROR_TO_CONVERT_METADATA: number;
    static ABORT: number;
    static TIMEOUT: number;
    static ERROR: number;
    static ERROR_HTML5_SUPPORT: number;
    static ERROR_LOAD_PLUGIN: number;
    static ERROR_MANIFEST_DASH: number;
    /**
     * Return message by code error
     *
     * @param errorCode error code number
     */
    static getMessage: (errorCode: any) => string;
}
//# sourceMappingURL=error-type.d.ts.map