import type { IntegrationEditorFormProps } from "../../adapter";
/**
 * A integração tem API para documentar: sem permissões declaradas (Opex) sempre; com permissões, só quando declara a
 * chave de explorar (ex.: Tema, sem API, não mostra o card).
 */
export declare function hasApiDocs(def: Pick<IntegrationEditorFormProps["def"], "permissions">): boolean;
/** Formulário de configuração da integração (coluna da esquerda). */
export declare function EditorForm(props: IntegrationEditorFormProps): import("react").JSX.Element;
