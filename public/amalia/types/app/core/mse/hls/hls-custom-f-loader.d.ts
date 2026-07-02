import { FragmentLoaderContext, Loader } from 'hls.js';
declare const CustomFragmentLoader_base: new (config: any) => Loader<FragmentLoaderContext>;
/**
 * Specified custom loader when uses switch channel audio,  loader  retry to load audio channel segment
 */
export declare class CustomFragmentLoader extends CustomFragmentLoader_base implements Loader<FragmentLoaderContext> {
    load(context: FragmentLoaderContext, loaderConfig: any, callbacks: any): void;
}
export {};
//# sourceMappingURL=hls-custom-f-loader.d.ts.map