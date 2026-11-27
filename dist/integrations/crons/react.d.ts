import { type IntegrationClientAdapter } from "../../react/adapter";
import { CronsEditorForm, type CronsExtraTab } from "../../react/central/detail/CronsEditorForm";
export type { CronsExtraTab } from "../../react/central/detail/CronsEditorForm";
export { CronsEditorForm };
/** Página da integração Crons em abas (Geral, Rotinas e as abas extras do app). */
export declare function cronsClient(options?: {
    tabs?: readonly CronsExtraTab[];
}): IntegrationClientAdapter;
