import * as React from 'react';
import { ReactNode } from 'react';

/** Dimensões de um card no skeleton das listas (mesma altura do card com nome e sublabel). */
declare const ACTIVE_ITEM_ROW_SKELETON_CLASS = "h-[62px] w-full rounded-lg";
interface ActiveItemRowProps {
    label: string;
    sublabel?: ReactNode;
    /** Item em uso: selo "Em uso", destaque e card sem ação de ativar. */
    active: boolean;
    /** Rótulo acessível do card clicável, com o nome do item (ex.: "Usar a conta Pessoal"). */
    activateLabel: string;
    activateDisabled?: boolean;
    /** `false`: o item não pode ser posto em uso (card sem o botão que cobre a linha). */
    activatable?: boolean;
    onActivate: () => void;
    /**
     * Lista com vários itens em uso (chaves de API, OPE-179): o card em uso também é clicável e o clique o
     * tira de uso. Sem ele (ex.: contas do OpenCode), o item em uso não tem ação no card.
     */
    onDeactivate?: () => void;
    /** Rótulo acessível do card em uso quando `onDeactivate` existe (ex.: "Tirar a chave Pessoal de uso"). */
    deactivateLabel?: string;
    /** Sem ele, não há o botão de renomear. */
    onRename?: () => void;
    /** Sem ele, não há o botão de remover. */
    onRemove?: () => void;
    /** Selos ao lado do nome (ex.: o estado de uma versão). */
    badges?: ReactNode;
    /** Ações extras antes de renomear (ex.: substituir o segredo). */
    actions?: ReactNode;
    /** Conteúdo no lugar da linha (ex.: o `InlineRenameField` durante a edição). */
    editing?: ReactNode;
    /** Avisos abaixo da linha e diálogos do item. */
    children?: ReactNode;
}
/**
 * Card de uma lista com itens em uso (contas dos providers do OpenCode, uma em uso; chaves de API dos
 * provedores de IA, várias em uso com `onDeactivate`). O selo "Em uso" fica à direita do nome, compacto, sem mudar a altura da linha do nome
 * (`h-5`). O card inteiro ativa o item: um `<button>` real cobre o card (Tab + Enter/Espaço nativos) e
 * as ações ficam numa camada acima dele, sem botão dentro de botão. As ações aparecem no hover ou no
 * foco do card (sempre visíveis em telas de toque) e continuam no DOM para o teclado.
 */
declare function ActiveItemRow({ label, sublabel, active, activateLabel, activateDisabled, activatable, onActivate, onDeactivate, deactivateLabel, onRename, onRemove, badges, actions, editing, children }: ActiveItemRowProps): React.JSX.Element;

export { ACTIVE_ITEM_ROW_SKELETON_CLASS, ActiveItemRow };
