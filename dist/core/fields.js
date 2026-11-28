/**
 * Campos de uma integração: públicos (visíveis e editáveis na tela) e privados (segredos cifrados).
 * Módulo PURO: a tela usa as mesmas definições para desenhar o formulário e o servidor para validar,
 * resolver padrões e decidir o que cifrar.
 */
export const INTEGRATION_SOURCE_LABELS = {
    library: "Biblioteca",
    app: "Próprio",
};
/**
 * Valores que todo documento novo de `integration_configs` continua gravando. O app não usa mais o
 * ambiente nem o modo debug (o debug é sempre ativo), mas versões anteriores que leem o mesmo banco
 * exigem `environment` no schema delas: os campos ficam só por compatibilidade.
 */
export const LEGACY_DOC_DEFAULTS = { environment: "externo", debugMode: false };
/** Campos gravados só pela rota do próprio card ou pela configuração automática (fora do detalhe e do PATCH genérico). */
export const isCardManagedField = (field) => field.group === "card" || field.managed === true;
/** Valor de um campo para a condição: vazio cai no default do campo controlador. */
function conditionValue(fields, values, key) {
    const raw = values[key];
    if (raw !== undefined && raw !== null && raw !== "")
        return String(raw);
    const controller = fields.find((field) => field.key === key);
    return controller?.defaultValue === undefined ? "" : String(controller.defaultValue);
}
export function isConditionMet(condition, fields, values) {
    if (!condition)
        return true;
    return conditionValue(fields, values, condition.field) === condition.equals;
}
/** O campo aparece (e vale) com os valores informados? */
export function isPublicFieldVisible(field, fields, values) {
    return isConditionMet(field.visibleWhen, fields, values);
}
/**
 * Campo condicional obrigatório que ficaria vazio com os valores informados. Só olha campos com
 * `visibleWhen` e só quando a mudança (`touched`) toca o campo ou o seu controlador — assim trocar
 * o modo sem preencher o campo exigido é recusado, sem travar edições alheias em configurações
 * antigas.
 */
export function findMissingConditionalField(fields, values, touched) {
    return fields.find((field) => {
        if (!field.required || !field.visibleWhen)
            return false;
        if (!touched.includes(field.key) && !touched.includes(field.visibleWhen.field))
            return false;
        if (!isPublicFieldVisible(field, fields, values))
            return false;
        const value = values[field.key];
        return value === undefined || value === null || String(value).trim() === "";
    });
}
