export interface UmamiAccess {
    url?: string;
    apiKey?: string;
    username?: string;
    password?: string;
}
export interface UmamiWebsite {
    id: string;
    name: string;
    domain: string | null;
}
/** Hora só até 48 h: acima disso, o Umami troca a unidade sem avisar. */
export interface UmamiSeriesRange {
    startAt: number;
    endAt: number;
    unit: "hour" | "day";
    /** Fuso IANA dos grupos (ex.: `America/Sao_Paulo`). */
    timezone: string;
}
export interface UmamiSeriesPoint {
    /** Início do grupo no fuso pedido: `AAAA-MM-DD` ou `AAAA-MM-DDTHH:00`. */
    bucket: string;
    count: number;
}
export interface UmamiReader {
    websites(signal?: AbortSignal): Promise<UmamiWebsite[]>;
    pageviews(websiteId: string, startAt: number, endAt: number, signal?: AbortSignal): Promise<number>;
    /** Eventos personalizados por nome. */
    events(websiteId: string, startAt: number, endAt: number, signal?: AbortSignal): Promise<{
        name: string;
        count: number;
    }[]>;
    /** Os mesmos eventos, só os enviados com esta `tag` (ex.: o build da página). */
    eventsByTag(websiteId: string, tag: string, startAt: number, endAt: number, signal?: AbortSignal): Promise<{
        name: string;
        count: number;
    }[]>;
    /** Páginas vistas ao longo do tempo. Só grupos com visitas. */
    pageviewSeries(websiteId: string, range: UmamiSeriesRange, signal?: AbortSignal): Promise<UmamiSeriesPoint[]>;
    /** Eventos personalizados ao longo do tempo. */
    eventSeries(websiteId: string, range: UmamiSeriesRange, signal?: AbortSignal): Promise<(UmamiSeriesPoint & {
        name: string;
    })[]>;
}
export declare function umamiReader(access: UmamiAccess): UmamiReader;
