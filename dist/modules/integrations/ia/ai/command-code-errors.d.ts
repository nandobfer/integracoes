/** Mensagens acionáveis (pt-BR, sem a chave) para os status HTTP do Provider API do Command Code (módulo PURO, OPE-190). */
declare function commandCodeStatusMessage(status: number, options?: {
    upgradeRequired?: boolean;
}): string | null;
/** O corpo de um 403 indica plano sem acesso à API (`upgrade_required`). */
declare function isCommandCodeUpgradeRequired(body: string): boolean;

export { commandCodeStatusMessage, isCommandCodeUpgradeRequired };
