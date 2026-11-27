import type { StoredApiKey } from "../../../../../server/store";
export declare function keyBillingNotices(provider: string, items: readonly StoredApiKey[], now?: Date): Promise<Map<string, string[]>>;
