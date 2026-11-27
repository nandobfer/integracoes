import { type AiApiKeyProviderId } from "../../api-keys";
/**
 * Chaves de API nomeadas do provedor (aba Configuração, OPE-155/OPE-179): várias chaves, **várias em uso**
 * (rodízio por geração, com troca para a próxima quando uma falha) e **uma principal** (Engramind e
 * teste do provedor). Sem chave em uso o provedor fica "Não configurado". O segredo nunca é exibido.
 */
export declare function ApiKeysCard({ provider, providerName }: {
    provider: AiApiKeyProviderId;
    providerName: string;
}): import("react").JSX.Element;
