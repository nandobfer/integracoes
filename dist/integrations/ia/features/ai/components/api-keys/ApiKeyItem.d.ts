import { type AiApiKeyDto, type AiApiKeyProviderId } from "../../api-keys";
interface ApiKeyItemProps {
    provider: AiApiKeyProviderId;
    providerName: string;
    apiKey: AiApiKeyDto;
    /** Há outras chaves no provedor (a principal não pode ser removida sem eleger outra). */
    hasOthers: boolean;
    onReplaceSecret: (apiKey: AiApiKeyDto) => void;
    /** Abre o plano de cobrança (OPE-203); ausente nos provedores sem plano (JEV). */
    onEditBilling?: (apiKey: AiApiKeyDto) => void;
}
export declare const PRIMARY_KEY_RULE_MESSAGE = "Esta \u00E9 a chave principal: torne outra chave principal antes";
/**
 * Uma chave de API (OPE-179): o clique no card põe ou tira a chave do rodízio; a principal tem o selo
 * "Principal" e não sai de uso; as demais têm "Tornar principal". Substituir o segredo, renomear (inline)
 * e remover (com confirmação) seguem como antes.
 */
export declare function ApiKeyItem({ provider, providerName, apiKey, hasOthers, onReplaceSecret, onEditBilling }: ApiKeyItemProps): import("react").JSX.Element;
export {};
