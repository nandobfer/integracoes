/**
 * Cobrança além da cota da assinatura, nas chaves em uso: `off` = comprovadamente desligada em todas; `on` = ao menos uma
 * passa a cobrar quando a cota acaba; `unknown` = não deu para confirmar. Quem exige não gastar além da cota só segue em `off`.
 */
export interface SubscriptionExtraUsage {
    state: "off" | "on" | "unknown";
    /** Nomes das chaves que levaram ao estado; vazio em `off`. */
    keys: string[];
}
export declare function extraUsageOf(keys: readonly {
    name: string;
    enabled: boolean | null;
}[]): SubscriptionExtraUsage;
