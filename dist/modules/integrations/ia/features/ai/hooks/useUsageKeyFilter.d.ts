import { U as UsageKeyOption } from '../../../../../../usage-key-filter-BeOmL4m_.js';
import { A as AiApiKeyProviderId } from '../../../../../../api-keys-Dgem17Ae.js';
import 'zod';
import '../../../../../../providers-CEVJvx5c.js';
import '../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../crons-C8xbExL1.js';
import '../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../fields-PhumHk9B.js';
import '../../../../../../schemas-B6jUdScO.js';

/**
 * Filtro "Chave de API" dos painéis de consumo (OPE-155), na URL (`usageKey`, padrão Todas). Um id
 * que não existe mais no provedor volta para "Todas". Sem chaveiro (`null`), vale sempre "Todas".
 */
declare function useUsageKeyFilter(provider: AiApiKeyProviderId | null): {
    value: string;
    options: UsageKeyOption[];
    setValue: (usageKey: string) => void;
    reset: () => void;
};

export { useUsageKeyFilter };
