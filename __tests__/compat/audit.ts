/** Ponte dos testes portados do Opex: `@/lib/audit/record`. */
export const AcaoAuditoria = { CRIAR: "CRIAR", ATUALIZAR: "ATUALIZAR", EXCLUIR: "EXCLUIR" } as const
export async function recordAudit(_entry: unknown): Promise<void> {}
