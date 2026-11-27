import { CronJobConfig } from './crons.js';
import './schedule.js';

/**
 * Campos de uma integração: públicos (visíveis e editáveis na tela) e privados (segredos cifrados).
 * Módulo PURO: a tela usa as mesmas definições para desenhar o formulário e o servidor para validar,
 * resolver padrões e decidir o que cifrar.
 */

type IntegrationEnvironment = "interno" | "externo";
declare const INTEGRATION_ENVIRONMENT_LABELS: Record<IntegrationEnvironment, string>;
/**
 * `token`: texto visível com ações Copiar e Gerar novo token (ex.: token entregue a clientes).
 * `textarea`: texto longo (até 2000 caracteres). `select`: um dos `options` em lista suspensa.
 * `segmented`: um dos `options` em botões lado a lado (poucas opções, ex.: Cluster | Host).
 */
type PublicFieldKind = "text" | "url" | "number" | "boolean" | "token" | "textarea" | "select" | "segmented" | "cron-jobs";
/**
 * Card que desenha o campo. Sem grupo, o campo aparece em "Campos públicos"/"Campos privados".
 * `card`: campo gravado SOMENTE pela rota de um card próprio da integração — fica fora do
 * detalhe e do PATCH genérico.
 */
type FieldGroup = "card";
interface FieldOption {
    readonly value: string;
    readonly label: string;
}
/** Campo exibido (e exigido) só quando outro campo público tem o valor indicado. */
interface FieldCondition {
    readonly field: string;
    readonly equals: string;
}
type PublicFieldValue = string | number | boolean | CronJobConfig[];
interface PublicFieldDef {
    readonly key: string;
    readonly label: string;
    readonly description?: string;
    readonly kind: PublicFieldKind;
    /** Variáveis de ambiente legadas, em ordem de preferência. */
    readonly env?: readonly string[];
    readonly defaultValue?: PublicFieldValue;
    readonly placeholder?: string;
    readonly unit?: string;
    readonly min?: number;
    readonly max?: number;
    readonly required?: boolean;
    /** Somente `select` e `segmented`. */
    readonly options?: readonly FieldOption[];
    readonly group?: FieldGroup;
    /**
     * Sem condição, o campo sempre aparece. Com condição, some da tela quando ela não vale e o
     * valor salvo é preservado (volta a valer quando a condição volta a ser verdadeira).
     */
    readonly visibleWhen?: FieldCondition;
    /** Somente `url`: aceita só a origem (`esquema://host:porta`), sem caminho. */
    readonly urlOriginOnly?: boolean;
    /**
     * Somente `url`: endereços do navegador para o Pusher/Soketi, um ou mais (separados por vírgula),
     * cada um com caminho opcional; o cliente usa o que combina com o host da página.
     */
    readonly pusherClientUrls?: boolean;
}
interface SecretFieldDef {
    readonly key: string;
    readonly label: string;
    readonly description?: string;
    readonly env?: readonly string[];
    readonly required?: boolean;
    readonly group?: FieldGroup;
    /** Valor de várias linhas (ex.: chave privada SSH): a tela usa área de texto mascarada. */
    readonly multiline?: boolean;
    /**
     * Segredo resolvido do **chaveiro** da integração (várias chaves nomeadas, a principal),
     * não de `secretValues`. Gerenciado só pelas rotas de chaves; o PATCH genérico o recusa.
     */
    readonly keyRing?: boolean;
    /**
     * Gravado SOMENTE pela configuração automática da própria integração (ex.: token emitido pelo
     * app): fica fora do PATCH genérico e da tela de segredos. Equivale a `group: "card"` sem card.
     */
    readonly managed?: boolean;
    /** Obrigatório só quando um campo público tem o valor indicado. */
    readonly requiredWhen?: FieldCondition;
}
/** Campos gravados só pela rota do próprio card ou pela configuração automática (fora do detalhe e do PATCH genérico). */
declare const isCardManagedField: (field: {
    group?: FieldGroup;
    managed?: boolean;
}) => boolean;
declare function isConditionMet(condition: FieldCondition | undefined, fields: readonly PublicFieldDef[], values: Record<string, unknown>): boolean;
/** O campo aparece (e vale) com os valores informados? */
declare function isPublicFieldVisible(field: PublicFieldDef, fields: readonly PublicFieldDef[], values: Record<string, unknown>): boolean;
/**
 * Campo condicional obrigatório que ficaria vazio com os valores informados. Só olha campos com
 * `visibleWhen` e só quando a mudança (`touched`) toca o campo ou o seu controlador — assim trocar
 * o modo sem preencher o campo exigido é recusado, sem travar edições alheias em configurações
 * antigas.
 */
declare function findMissingConditionalField(fields: readonly PublicFieldDef[], values: Record<string, unknown>, touched: readonly string[]): PublicFieldDef | undefined;

export { type FieldCondition, type FieldGroup, type FieldOption, INTEGRATION_ENVIRONMENT_LABELS, type IntegrationEnvironment, type PublicFieldDef, type PublicFieldKind, type PublicFieldValue, type SecretFieldDef, findMissingConditionalField, isCardManagedField, isConditionMet, isPublicFieldVisible };
