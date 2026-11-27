import * as React from 'react';
import { ReactElement, ReactNode } from 'react';
import { FuseOptionKey } from 'fuse.js';

interface SearchPickerProps<T> {
    /** Elemento que abre a busca (botão ou campo); recebe o estado aberto/fechado do popover. */
    trigger: ReactElement;
    items: readonly T[];
    getKey: (item: T) => string;
    /** Conteúdo da opção (foto, nome, preço...). `state.searching`: há termo (ex.: mostrar o caminho na árvore). */
    renderItem: (item: T, state: {
        searching: boolean;
        selected: boolean;
    }) => ReactNode;
    onPick: (item: T) => void;
    /**
     * Busca LOCAL (fuse.js, tolera erro de digitação) nestes campos. Sem `searchKeys`, a lista não é
     * filtrada aqui: use `onSearchChange` para buscar no servidor.
     */
    searchKeys?: FuseOptionKey<T>[];
    /** Filtro local próprio (ex.: trecho sem acento), no lugar da busca tolerante do fuse.js. */
    filterItems?: (items: readonly T[], term: string) => T[];
    /**
     * Ordena as opções ANTES da busca (ex.: repositórios usados recentemente primeiro). Sem termo,
     * essa é a ordem da lista; com termo, o fuse.js reordena por relevância e a ordenação de entrada
     * decide os empates. Memoize a função para não recriar o índice a cada render.
     */
    orderItems?: (items: readonly T[]) => T[];
    /**
     * Itens fixados no topo (ex.: modelos favoritos). Diferente de `orderItems`, vale DEPOIS da busca:
     * com termo, os fixados que casam vêm antes dos demais (cada bloco na ordem de relevância), e o
     * corte de itens visíveis acontece depois, para nenhum fixado ficar de fora.
     */
    pinFirst?: (item: T) => boolean;
    /**
     * Ação à direita da opção (ex.: estrela de favorito). Fica FORA do botão da opção: clicar nela não
     * escolhe o item nem fecha a lista.
     */
    renderItemAction?: (item: T) => ReactNode;
    onSearchChange?: (term: string) => void;
    onOpenChange?: (open: boolean) => void;
    /**
     * Ao fechar, recebe o evento de restauração de foco no gatilho. Ex.: quem escolheu um item e vai
     * devolver o foco para outro campo chama `event.preventDefault()` para o gatilho não retomá-lo.
     */
    onCloseAutoFocus?: (event: Event) => void;
    /** Motivo do bloqueio (vira dica da opção) ou `false` quando a opção pode ser escolhida. */
    disabledReason?: (item: T) => string | false;
    loading?: boolean;
    fetching?: boolean;
    disabled?: boolean;
    placeholder?: string;
    searchLabel: string;
    listLabel: string;
    emptyText: string;
    emptySearchText: string;
    loadingText?: string;
    align?: "start" | "center" | "end";
    /** Popover na largura do gatilho (campo de largura total) em vez de largura fixa. */
    matchTriggerWidth?: boolean;
    /** Conteúdo fixo abaixo da lista (ex.: link "Ver todas"). */
    footer?: ReactNode;
    /** Classe do popover (largura). */
    contentClassName?: string;
    /**
     * Seleção múltipla: chaves marcadas (a opção mostra a marca e `aria-checked`). Combine com
     * `closeOnPick={false}` para a lista ficar aberta enquanto o usuário marca e desmarca.
     */
    selectedKeys?: readonly string[];
    /** Fecha ao escolher (padrão). Em seleção múltipla, `false`. */
    closeOnPick?: boolean;
    /**
     * Árvore: chave do pai de cada item (os itens vêm na ordem de leitura, pai antes dos filhos). Sem
     * busca, as opções aparecem recuadas por nível (`getDepth`); com busca, os ancestrais de cada
     * resultado continuam visíveis, para o resultado não perder o contexto.
     */
    getParentKey?: (item: T) => string | null;
    getDepth?: (item: T) => number;
}
/**
 * Busca com lista em popover para escolher UM item de uma lista grande (produto, oferta, item da
 * oferta): campo de busca, opções ricas com entrada/saída animadas, ↑/↓ + Enter para escolher e
 * Esc para fechar. Fecha e limpa a busca ao escolher. A ordem das opções é a recebida, salvo
 * `orderItems` (ex.: uso recente).
 */
/** Separação estável: os itens fixados primeiro, cada bloco na ordem recebida. */
declare function pinItemsFirst<T>(items: readonly T[], isPinned: (item: T) => boolean): T[];
/**
 * Resultados de busca numa árvore com os ancestrais de cada um (na ordem original), para o resultado
 * aparecer dentro do seu caminho.
 */
declare function withAncestors<T>(ordered: readonly T[], found: readonly T[], getKey: (item: T) => string, getParentKey: (item: T) => string | null): T[];
declare function SearchPicker<T>({ trigger, items, getKey, renderItem, onPick, searchKeys, filterItems, orderItems, pinFirst, renderItemAction, onSearchChange, onOpenChange, onCloseAutoFocus, disabledReason, loading, fetching, disabled, placeholder, searchLabel, listLabel, emptyText, emptySearchText, loadingText, align, matchTriggerWidth, footer, contentClassName, selectedKeys, closeOnPick, getParentKey, getDepth, }: SearchPickerProps<T>): React.JSX.Element;

export { SearchPicker, type SearchPickerProps, pinItemsFirst, withAncestors };
