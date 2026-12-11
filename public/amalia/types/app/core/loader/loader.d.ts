/**
 * Loader interface
 */
export interface Loader<T> {
    load(params: any, headers?: Array<string>): Promise<T>;
}
//# sourceMappingURL=loader.d.ts.map