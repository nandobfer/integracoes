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
}
export declare function umamiReader(access: UmamiAccess): UmamiReader;
