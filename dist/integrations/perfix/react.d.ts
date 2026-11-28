import { type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter";
import { type PerfixTexts } from "./components";
export * from "./components";
export * from "./hooks";
/**
 * Página da integração Perfix em abas: Geral (versão em uso e o cadastro de novos usuários, que grava pela própria rota
 * com o salvar dele), Perfis (globais e por grupo, só leitura) e Escopos.
 */
export declare function PerfixEditorForm({ def, data, readOnly, texts }: IntegrationEditorFormProps & {
    texts?: PerfixTexts;
}): import("react").JSX.Element;
/** Adaptador de cliente: o editor em abas, com os textos e atalhos do app. */
export declare function perfixClient(options?: {
    texts?: Partial<PerfixTexts>;
}): IntegrationClientAdapter;
