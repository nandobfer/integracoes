import { StoredApiKey } from '../../../../../server/store-types.js';
import '../../../../../core/fields.js';
import '../../../../../core/crons.js';
import '../../../../../core/schedule.js';
import '../../../../../server/secret-box.js';

declare function keyBillingNotices(provider: string, items: readonly StoredApiKey[], now?: Date): Promise<Map<string, string[]>>;

export { keyBillingNotices };
