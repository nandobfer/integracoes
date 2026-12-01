import type { FieldErrors } from "react-hook-form";
import type { AiHubTabProps } from "./AiEditorForm";
/**
 * Aba genérica de um agente de texto em Integrações › Agentes: ligar, provedor e modelo (com reservas), amostragem e
 * instruções extras, lidas e gravadas por `GET`/`PUT` em `path` (rota do app, auditada pelo core de IA). Fica dentro do
 * `<form>` do hub: sem `<form>` próprio (aninhado, o navegador enviava o formulário sozinho; MON-4); Salvar chama o
 * `handleSubmit` direto.
 */
export interface AiAgentSettingsTabProps extends AiHubTabProps {
    agent: {
        label: string;
        role: string;
    };
    /** Rota da configuração na API da central (ex.: `/integrations/landing-agents/bloco`). */
    path: string;
    queryKey: readonly unknown[];
    /** Prefixo dos ids dos campos. */
    idPrefix: string;
    /** Texto quando o agente pode ser usado (ex.: "Disponível no editor da página de apresentação."). */
    availableText: string;
    /** Exemplo das instruções extras. */
    instructionsPlaceholder?: string;
    /** Descrição do card "Geração". */
    generationDescription?: string;
}
/** Primeira mensagem de erro da validação (campos aninhados, como as reservas, inclusive). */
export declare function firstErrorMessage(errors: FieldErrors): string | null;
export declare function AiAgentSettingsTab({ agent, path, queryKey, idPrefix, availableText, instructionsPlaceholder, generationDescription, onDirtyChange }: AiAgentSettingsTabProps): import("react").JSX.Element;
