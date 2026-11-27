/** Ponte dos testes portados do Opex: `@/lib/db` (o runtime de teste chama `dbConnect` daqui, então `vi.mock` vale). */
export async function dbConnect(): Promise<void> {}
export { AcaoAuditoria, recordAudit } from "./audit"
