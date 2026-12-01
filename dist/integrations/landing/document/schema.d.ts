import { z, type ZodType } from "zod";
import { type LandingBlock, type LandingBlockMotion, type LandingDocument, type LandingKitModel, type LandingPageMotion, type LandingSection, type LandingSectionMotion } from "./definition";
import { type LandingResponsive } from "./tokens";
export declare function responsiveSchema<S extends ZodType>(value: S): z.ZodObject<{
    base: z.ZodNullable<S>;
    lg: z.ZodNullable<S>;
}, z.core.$strict>;
export interface LandingDocumentSchemas {
    spacing: ZodType<string>;
    responsiveSpacing: ZodType<LandingResponsive<string>>;
    textStyle: ZodType<LandingBlock["estilo"]>;
    columns: ZodType<LandingBlock["colunas"]>;
    block: ZodType<LandingBlock>;
    section: ZodType<LandingSection>;
    /** Documento completo, com as regras da página. */
    document: ZodType<LandingDocument>;
    /** Leitura do que está gravado: migra o formato antigo e valida como `document`. */
    storedDocument: ZodType<LandingDocument>;
    seo: ZodType<LandingDocument["seo"]>;
    /** Schema do conteúdo de um tipo de bloco. */
    content(tipo: string): ZodType | undefined;
    /** Movimento (só com `movimentos` no kit). */
    motion: {
        page: ZodType<LandingPageMotion>;
        section: ZodType<LandingSectionMotion>;
        block: ZodType<LandingBlockMotion>;
    } | null;
}
/**
 * Completa um documento v2 gravado num formato anterior do kit: o `normalizar` de cada bloco e depois o do kit. Nunca
 * lança (o que não dá para completar fica como está e o schema recusa); devolve uma cópia.
 */
export declare function normalizeLandingDocument(model: LandingKitModel, value: unknown): unknown;
export declare function landingDocumentSchemas(model: LandingKitModel): LandingDocumentSchemas;
/** Primeira mensagem de um erro de validação, com o caminho legível (para respostas 422 e avisos). */
export declare function firstIssueMessage(error: z.ZodError): string;
