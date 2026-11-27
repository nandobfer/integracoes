import { Dispatch, SetStateAction } from 'react';

interface UrlFilterCodec<T> {
    parse: (raw: string | null, fallback: T) => T;
    serialize: (value: T) => string;
}
type UrlFilterSchema<T extends object> = {
    [K in keyof T]: UrlFilterCodec<T[K]>;
};
declare const urlFilterCodecs: {
    string<T extends string = string>(allowed?: readonly T[]): UrlFilterCodec<T>;
    strings<T extends string = string>(allowed?: readonly T[]): UrlFilterCodec<T[]>;
    /** Liga/desliga: só `true` vai para a URL; ausente ou outro valor é o padrão. */
    boolean(): UrlFilterCodec<boolean>;
    booleans(): UrlFilterCodec<boolean[]>;
};
declare function parseUrlFilters<T extends object>(search: string, defaults: T, schema: UrlFilterSchema<T>): T;
declare function serializeUrlFilters<T extends object>(search: string, values: T, defaults: T, schema: UrlFilterSchema<T>): string;
declare function serializeAllUrlFilters<T extends object>(values: T, schema: UrlFilterSchema<T>): string;
declare function useUrlFilters<T extends object>(defaults: T, schema: UrlFilterSchema<T>, getFallback?: () => T | null, navigationSearch?: string): [T, Dispatch<SetStateAction<T>>, () => void];

export { type UrlFilterCodec, type UrlFilterSchema, parseUrlFilters, serializeAllUrlFilters, serializeUrlFilters, urlFilterCodecs, useUrlFilters };
