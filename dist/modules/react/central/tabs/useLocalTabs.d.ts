/**
 * Abas com estado **local** (não vão à URL), com o mesmo formato de retorno de
 * `useIntegrationTab` para reusar `IntegrationTabs` (troca animada e "Descartar alterações?").
 *
 * Use quando a página já reserva `?aba` para outro nível de abas — é o caso da aba
 * "Desenvolvimento agêntico" (`AgenticTab`), que tem abas internas dentro de `AiEditorForm`.
 * A troca de aba com alterações não salvas abre a confirmação (`pendingTab` até confirmar).
 */
declare function useLocalTabs<T extends string>(fallback: T, hasChanges: boolean, discard: () => void): {
    tab: T;
    requestTab: (next: T) => void;
    pendingTab: T | null;
    confirmDiscard: () => void;
    cancelDiscard: () => void;
};

export { useLocalTabs };
