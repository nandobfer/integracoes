import { z, type ZodType } from "zod";
import { type LandingBlock, type LandingDocument, type LandingKitModel, type LandingSection } from "./definition";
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
}
export declare function landingDocumentSchemas(model: LandingKitModel): LandingDocumentSchemas;
/** Primeira mensagem de um erro de validação, com o caminho legível (para respostas 422 e avisos). */
export declare function firstIssueMessage(error: z.ZodError): string;
