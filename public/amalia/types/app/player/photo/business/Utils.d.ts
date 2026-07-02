export default class Utils {
    private static guidCounter;
    /**
     * Check if needle is in haystack array
     * @public
     * @static
     * @param {} needle
     * @param {array} haystack
     * @return boolean
     */
    static inArray(needle: any, haystack: any[]): boolean;
    static guid(): string;
    static truncate(str: string, limit?: number, overflow?: string): string;
    static isObject(item: any): boolean;
    static mergeDeep(target: any, ...sources: any): any;
    private static mergeDeepObject;
    private static getUniqueSuffix;
    static roundToMultiple(n: number, m: number): number;
    static roundToSteps(value: number, steps?: number[], which?: string): number;
}
//# sourceMappingURL=Utils.d.ts.map