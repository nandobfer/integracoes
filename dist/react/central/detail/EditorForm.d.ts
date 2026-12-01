import type { IntegrationEditorFormProps } from "../../adapter";
/**
 * A integração tem API para documentar: `apiDocs: false` nunca (ex.: Tema, SMTP, sem API); senão, sem permissões
 * declaradas (Opex) sempre e, com permissões, só quando declara a chave de explorar.
 */
export declare function hasApiDocs(def: Pick<IntegrationEditorFormProps["def"], "permissions" | "apiDocs">): boolean;
/** Formulário de configuração da integração (coluna da esquerda). */
export declare function EditorForm(props: IntegrationEditorFormProps): import("react").JSX.Element;
