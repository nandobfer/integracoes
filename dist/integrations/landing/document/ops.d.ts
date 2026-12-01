import { z } from "zod";
import { type LandingDocument } from "./definition";
export declare const LANDING_STYLE_FIELDS: readonly ["fonte", "cor", "peso", "tamanho", "alturaLinha", "alinhamento"];
export declare const LANDING_SECTION_FIELDS: readonly ["visivel", "rotuloMenu", "layout.modo", "layout.colunas", "espacamento.topo", "espacamento.base", "espacamento.gap"];
/** Todos os campos de movimento (os de página, seção e bloco); cada alvo aceita só os seus. */
export declare const LANDING_MOTION_FIELDS: [string, ...string[]];
export declare const landingOpSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    op: z.ZodLiteral<"set-field">;
    bloco: z.ZodString;
    campo: z.ZodString;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-style">;
    bloco: z.ZodString;
    campo: z.ZodEnum<{
        tamanho: "tamanho";
        fonte: "fonte";
        cor: "cor";
        peso: "peso";
        alturaLinha: "alturaLinha";
        alinhamento: "alinhamento";
    }>;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-block-spacing">;
    bloco: z.ZodString;
    campo: z.ZodEnum<{
        depois: "depois";
        antes: "antes";
    }>;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-block-columns">;
    bloco: z.ZodString;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-section">;
    secao: z.ZodString;
    campo: z.ZodEnum<{
        visivel: "visivel";
        rotuloMenu: "rotuloMenu";
        "layout.modo": "layout.modo";
        "layout.colunas": "layout.colunas";
        "espacamento.topo": "espacamento.topo";
        "espacamento.base": "espacamento.base";
        "espacamento.gap": "espacamento.gap";
    }>;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-seo">;
    campo: z.ZodEnum<{
        titulo: "titulo";
        descricao: "descricao";
    }>;
    valor: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"insert-block">;
    secao: z.ZodString;
    indice: z.ZodNumber;
    bloco: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"remove-block">;
    bloco: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"move-block">;
    bloco: z.ZodString;
    secao: z.ZodString;
    indice: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"replace-block">;
    bloco: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"insert-section">;
    indice: z.ZodNumber;
    secao: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"remove-section">;
    secao: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"move-section">;
    secao: z.ZodString;
    indice: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-motion">;
    alvo: z.ZodEnum<{
        secao: "secao";
        bloco: "bloco";
        pagina: "pagina";
    }>;
    id: z.ZodOptional<z.ZodString>;
    campo: z.ZodEnum<{
        [x: string]: string;
    }>;
    valor: z.ZodUnknown;
}, z.core.$strict>], "op">;
export type LandingOp = z.infer<typeof landingOpSchema>;
export declare const landingOpsSchema: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
    op: z.ZodLiteral<"set-field">;
    bloco: z.ZodString;
    campo: z.ZodString;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-style">;
    bloco: z.ZodString;
    campo: z.ZodEnum<{
        tamanho: "tamanho";
        fonte: "fonte";
        cor: "cor";
        peso: "peso";
        alturaLinha: "alturaLinha";
        alinhamento: "alinhamento";
    }>;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-block-spacing">;
    bloco: z.ZodString;
    campo: z.ZodEnum<{
        depois: "depois";
        antes: "antes";
    }>;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-block-columns">;
    bloco: z.ZodString;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-section">;
    secao: z.ZodString;
    campo: z.ZodEnum<{
        visivel: "visivel";
        rotuloMenu: "rotuloMenu";
        "layout.modo": "layout.modo";
        "layout.colunas": "layout.colunas";
        "espacamento.topo": "espacamento.topo";
        "espacamento.base": "espacamento.base";
        "espacamento.gap": "espacamento.gap";
    }>;
    valor: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-seo">;
    campo: z.ZodEnum<{
        titulo: "titulo";
        descricao: "descricao";
    }>;
    valor: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"insert-block">;
    secao: z.ZodString;
    indice: z.ZodNumber;
    bloco: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"remove-block">;
    bloco: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"move-block">;
    bloco: z.ZodString;
    secao: z.ZodString;
    indice: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"replace-block">;
    bloco: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"insert-section">;
    indice: z.ZodNumber;
    secao: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"remove-section">;
    secao: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"move-section">;
    secao: z.ZodString;
    indice: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"set-motion">;
    alvo: z.ZodEnum<{
        secao: "secao";
        bloco: "bloco";
        pagina: "pagina";
    }>;
    id: z.ZodOptional<z.ZodString>;
    campo: z.ZodEnum<{
        [x: string]: string;
    }>;
    valor: z.ZodUnknown;
}, z.core.$strict>], "op">>;
export declare class LandingOpError extends Error {
    constructor(message: string);
}
export declare const LANDING_MISSING_BLOCK = "O elemento n\u00E3o existe mais: outra pessoa pode t\u00EA-lo removido. A pr\u00E9via foi atualizada.";
export declare const LANDING_MISSING_SECTION = "A se\u00E7\u00E3o n\u00E3o existe mais: outra pessoa pode t\u00EA-la removido. A pr\u00E9via foi atualizada.";
export declare function readLandingPath(root: Record<string, unknown>, path: string): unknown;
/** Aplica as operações em ordem e devolve um documento NOVO (o original não muda). */
export declare function applyLandingOps(doc: LandingDocument, ops: readonly LandingOp[]): LandingDocument;
/** Operação inversa (desfazer), calculada sobre o documento ANTES da operação. */
export declare function invertLandingOp(before: LandingDocument, op: LandingOp): LandingOp;
/** Inversas de uma sequência (na ordem de desfazer) e o documento depois de aplicá-la. */
export declare function applyWithInverse(doc: LandingDocument, ops: readonly LandingOp[]): {
    doc: LandingDocument;
    inverse: LandingOp[];
};
/** Elementos atingidos por uma operação (travas e conflitos): blocos e, nas de seção, todos os blocos dela. */
export declare function landingOpTargets(doc: LandingDocument, op: LandingOp): {
    blocks: string[];
    sections: string[];
};
/** Operação que só muda o texto/estilo de um bloco (não muda a estrutura da página). */
export declare const isStructuralOp: (op: LandingOp) => boolean;
