import { type Dispatch, type SetStateAction } from "react";
export interface UrlFilterCodec<T> {
    parse: (raw: string | null, fallback: T) => T;
    serialize: (value: T) => string;
}
export type UrlFilterSchema<T extends object> = {
    [K in keyof T]: UrlFilterCodec<T[K]>;
};
export declare const urlFilterCodecs: {
    string<T extends string = string>(allowed?: readonly T[]): UrlFilterCodec<T>;
    strings<T extends string = string>(allowed?: readonly T[]): UrlFilterCodec<T[]>;
    /** Liga/desliga: só `true` vai para a URL; ausente ou outro valor é o padrão. */
    boolean(): UrlFilterCodec<boolean>;
    booleans(): UrlFilterCodec<boolean[]>;
};
export declare function parseUrlFilters<T extends object>(search: string, defaults: T, schema: UrlFilterSchema<T>): T;
export declare function serializeUrlFilters<T extends object>(search: string, values: T, defaults: T, schema: UrlFilterSchema<T>): string;
export declare function serializeAllUrlFilters<T extends object>(values: T, schema: UrlFilterSchema<T>): string;
export declare function useUrlFilters<T extends object>(defaults: T, schema: UrlFilterSchema<T>, getFallback?: () => T | null, navigationSearch?: string): [T, Dispatch<SetStateAction<T>>, () => void];
