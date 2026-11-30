import type { LandingBlock, LandingDocument, LandingFieldDef, LandingKitModel } from "../../document/definition";
/** Campos de um bloco a partir do caminho (`titulo`, `itens.#id.texto`) e os rótulos do contorno. Módulo PURO. */
export declare function fieldDefFor(model: LandingKitModel, tipo: string, path: string): LandingFieldDef | null;
/** O campo pode ficar vazio? (os de texto obrigatório voltam ao anterior). */
export declare function fieldAllowsEmpty(def: LandingFieldDef | null): boolean;
export declare function readField(block: LandingBlock, path: string): string;
/** "Título · Início", "Cartão 2 de Recursos". */
export declare function targetLabel(model: LandingKitModel, doc: LandingDocument, blockId: string, field?: string | null): string;
/** Primeiro campo de texto do bloco (o "Editar" do menu). */
export declare function firstTextField(model: LandingKitModel, block: LandingBlock): string | null;
/** O bloco tem conteúdo (remover pede confirmação)? */
export declare function blockHasContent(block: LandingBlock): boolean;
