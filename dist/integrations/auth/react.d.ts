import { type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter";
/**
 * "Provedores de entrada" na Autenticação: como a tela de entrada fica com os interruptores e as credenciais do
 * rascunho. Ao menos um método fica ligado: sem o Google utilizável, e-mail e senha não desligam.
 */
export declare function AuthMethodsCard({ data, draft }: Pick<IntegrationEditorFormProps, "data" | "draft">): import("react").JSX.Element;
/** Adaptador de cliente: o card "Provedores de entrada" no editor padrão. */
export declare function authClient(): IntegrationClientAdapter;
