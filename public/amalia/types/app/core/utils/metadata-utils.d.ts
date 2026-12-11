/**
 * Utils for format
 */
import { Metadata } from '../metadata/model/metadata';
import { TranscriptionAnnotation, TranscriptionLocalisation } from '../metadata/model/transcription-localisation';
import { Histogram } from '../metadata/model/histogram';
import { TimelineLocalisation } from '../metadata/model/timeline-localisation';
import { AnnotationLocalisation } from "../metadata/model/annotation-localisation";
export declare class MetadataUtils {
    /**
     * Return list of transcription
     * @param metadata localisation
     * @param parseLevel parse level
     * @param withSubLocalisations true for parse sub localisation
     */
    static getTranscriptionLocalisations(metadata: Metadata, parseLevel?: number, withSubLocalisations?: boolean): Array<TranscriptionLocalisation>;
    /**
     * Return list of annotation localisations (segments du module Segmentation)
     * @param metadata localisation
     * @param fps images par seconde : les `tcin`/`tcout` en `HH:MM:SS:FF` sont lus au cadre près (PXA-933)
     */
    static getAnnotationLocalisations(metadata: Metadata, fps?: number): Array<AnnotationLocalisation>;
    /**
     * In charge to parse transcription
     * @param l localisation
     * @param localisations transcription
     * @param parseLevel parse level
     * @param withSubLocalisations true for parse sub localisation
     * @param annotationsLoc
     */
    static parseTranscriptionLocalisations(l: any, localisations: Array<TranscriptionLocalisation>, parseLevel: number, withSubLocalisations: boolean, annotationsLoc: Array<TranscriptionAnnotation>): void;
    private static pushTranscriptionLocalisations;
    /**
     * Return list of histogram
     * @param metadata metadata
     */
    static getHistograms(metadata: Metadata): Array<Histogram>;
    /**
     * Parse timeline localisation
     * @param metadata amalia model
     */
    static getTimelineLocalisations(metadata: Metadata): Array<TimelineLocalisation>;
    /**
     * Convert metadata localisation to timeline localisation
     */
    private static parseTimelineLocalisation;
    private static pushTimelineLocalisation;
}
//# sourceMappingURL=metadata-utils.d.ts.map