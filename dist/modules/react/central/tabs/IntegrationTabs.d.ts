import * as React from 'react';
import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface IntegrationTabDef<T extends string> {
    id: T;
    label: string;
    icon: LucideIcon;
    /** Contador discreto ao lado do rótulo (ex.: vínculos, pessoas sem correspondência). */
    badge?: number | null;
}
interface IntegrationTabsProps<T extends string> {
    tabs: readonly IntegrationTabDef<T>[];
    active: T;
    onSelect: (tab: T) => void;
    /** Aba pedida enquanto há alterações não salvas (abre a confirmação). */
    pendingTab: T | null;
    onConfirmDiscard: () => void;
    onCancelDiscard: () => void;
    label: string;
    children: ReactNode;
}
/** Abas da página de uma integração, com troca animada e confirmação de descarte. */
declare function IntegrationTabs<T extends string>({ tabs, active, onSelect, pendingTab, onConfirmDiscard, onCancelDiscard, label, children }: IntegrationTabsProps<T>): React.JSX.Element;

export { type IntegrationTabDef, IntegrationTabs };
