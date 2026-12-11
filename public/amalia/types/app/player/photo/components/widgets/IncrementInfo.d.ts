import BaseHtmlElement from "../BaseHtmlElement";
export default class IncrementInfo extends BaseHtmlElement {
    private readonly _btnMinus;
    private readonly _btnPlus;
    private readonly _resultSpan;
    private readonly _increment;
    private readonly _steps;
    private readonly _max;
    private readonly _min;
    static readonly events: any;
    constructor(increment?: number, steps?: number[], min?: number, max?: number, settings?: any);
    increment(): void;
    decrement(): void;
    showRealSize(): void;
    setResultValue(value: number): number;
    private getCurrentValue;
    private normalizeValue;
    enable(): void;
    disable(): void;
    removeFromDom(): void;
}
//# sourceMappingURL=IncrementInfo.d.ts.map