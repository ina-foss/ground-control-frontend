import Hls from 'hls.js';
import { Interval } from '@flatten-js/interval-tree';
import { type Manifest, type ManifestStore } from '@contentauth/c2pa-web';
export interface C2PAConfig {
    enableTrustListVerification: boolean;
    wasmSrc?: string;
}
export declare class C2paManifestHelper {
    private readonly store;
    constructor(store: ManifestStore);
    containsSignature(): boolean;
    isValid(): boolean;
    getValidationErrors(): any[];
    getManifestMap(): Record<string, Manifest>;
    getActiveManifest(): Manifest | null;
    containsAIGeneratedContent(): boolean;
    getItem(item: 'ISSUER' | 'DATE' | 'VALIDATION_STATUS'): string;
    toString(): string;
}
export declare class C2paHlsBridge {
    private readonly config;
    private c2pa;
    private readonly hlsInstance;
    private fragValidationMap;
    constructor(config: C2PAConfig, hls: Hls);
    getC2PAMetaByTimeCode(timeCode: number): C2paManifestHelper | null;
    getTamperedWithIntervals(): Interval[];
    libReady(): boolean;
    dispose(): void;
    private initC2PA;
    private registerHLSEvents;
    private onFragLoading;
    private handleFragmentSuccess;
    runValidationQueue(levelKey: string): Promise<void>;
    private getCurrentLevelKey;
    private log;
    private warn;
    private error;
}
//# sourceMappingURL=hls-c2pa-bridge.d.ts.map