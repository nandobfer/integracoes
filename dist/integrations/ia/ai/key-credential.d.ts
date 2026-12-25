/**
 * Impressão do segredo de uma chave (SOMENTE servidor): diz se duas leituras são da mesma credencial, porque o segredo pode ser
 * trocado sem mudar o id. Não revela o segredo, mas não deve ir para log, banco nem navegador.
 */
export declare const credentialOf: ({ apiKey }: {
    apiKey: string;
}) => string;
