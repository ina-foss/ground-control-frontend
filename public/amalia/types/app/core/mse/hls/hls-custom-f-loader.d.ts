import { FragmentLoaderContext, Loader } from 'hls.js';
/**
 * Classe de base hissée dans une constante typée : un `extends (expr as ...)` inline fait
 * croire à l'analyse statique (Sonar S3854) que `super` n'est pas un constructeur.
 */
declare const BaseFragmentLoader: new (config: any) => Loader<FragmentLoaderContext>;
/**
 * Specified custom loader when uses switch channel audio,  loader  retry to load audio channel segment.
 * Carries also the accurate-seek flag (armed at slide-mode mouseup): the first fragment requested
 * while the flag is set gets accurate_seek=1 so the server cuts the segment on the exact frame,
 * not the previous keyframe — then the flag is consumed (one-shot), so only the landing fragment
 * of the exact seek pays the accurate cut, never the live seeks of the drag nor normal playback.
 */
export declare class CustomFragmentLoader extends BaseFragmentLoader implements Loader<FragmentLoaderContext> {
    /**
     * Config hls complète reçue du constructeur (référence partagée avec hlsPlayer.config) :
     * hls.js ne passe au load() qu'une copie de fragLoadPolicy.default
     * (getLoaderConfigWithoutReties), la consommation one-shot doit donc se faire ici.
     */
    private readonly hlsConfig;
    constructor(config: any);
    load(context: FragmentLoaderContext, loaderConfig: any, callbacks: any): void;
}
export {};
//# sourceMappingURL=hls-custom-f-loader.d.ts.map