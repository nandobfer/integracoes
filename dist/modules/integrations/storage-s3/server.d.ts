import * as _smithy_types from '@smithy/types';
import * as _aws_sdk_client_s3 from '@aws-sdk/client-s3';
import { I as IntegrationServerAdapter } from '../../../adapter-C1RKi1R9.js';
import { IntegrationTester } from '../../server/tester.js';
import '../../core/crons.js';
import '../../core/schedule.js';
import '../../core/definition.js';
import '../../core/fields.js';
import '../../core/registry.js';
import '../../server/secret-box.js';
import '../../server/store-types.js';
import '../../core/log-format.js';

/**
 * Quem vai usar a URL assinada: `browser` (upload direto do navegador, imagens e mídia) assina com
 * o **Endpoint público** quando configurado; `server` (outros serviços do lado do servidor) assina
 * com o Endpoint interno. A assinatura SigV4 inclui o host, então não dá para trocar o host depois.
 */
type SignedUrlAudience = "browser" | "server";
/** Como o storage respondeu a uma operação. */
type StorageErrorKind = "not_found" | "forbidden" | "unavailable";
interface StorageErrorInfo {
    kind: StorageErrorKind;
    /** Status HTTP da resposta (quando houve uma). */
    httpStatus: number | null;
    /** Nome/código do erro do SDK. */
    code: string | null;
}
/**
 * Classifica a falha de uma operação no storage.
 *
 * **403 nunca significa "objeto ausente"**: serviços S3 compatíveis respondem 403 para objeto
 * inexistente quando a credencial não tem permissão de listar o bucket. Proxies também podem
 * invalidar a assinatura ao converter HEAD em GET. Só `404`/`NoSuchKey` provam ausência;
 * o resto é recusa de acesso ou indisponibilidade
 * e o objeto pode estar lá.
 */
declare function storageErrorInfo(error: unknown): StorageErrorInfo;
/** Expiração (segundos) aplicada às URLs assinadas. */
declare const getSignedUrlExpiresIn: () => Promise<number>;
declare const uploadFile: (key: string, body: Buffer | Uint8Array | Blob | string, mimeType?: string) => Promise<_aws_sdk_client_s3.PutObjectCommandOutput>;
/**
 * URL assinada de GET. `downloadName` força o download com esse nome (Content-Disposition).
 * `audience` padrão `browser`; use `server` quando quem baixa é outro serviço do servidor.
 */
declare const getFileUrl: (key: string, options?: {
    downloadName?: string;
    audience?: SignedUrlAudience;
    expiresIn?: number;
}) => Promise<string>;
/**
 * URL assinada de UPLOAD (PUT direto do navegador ao bucket), para arquivos maiores que o limite de
 * corpo das rotas. O bucket precisa aceitar CORS de PUT a partir do domínio do app. `audience`
 * padrão `browser`; use `server` quando quem grava é outro serviço do servidor.
 */
declare const getUploadUrl: (key: string, mimeType: string, expiresIn?: number, audience?: SignedUrlAudience) => Promise<string>;
declare const getFileStream: (key: string) => Promise<_smithy_types.StreamingBlobPayloadOutputTypes | undefined>;
interface StoredFile {
    body: ReadableStream<Uint8Array> | null;
    contentType: string | undefined;
    contentLength: number | undefined;
    lastModified: Date | undefined;
    /** Presente quando o pedido levou `Range` (resposta 206). */
    contentRange: string | undefined;
    acceptRanges: string | undefined;
    etag: string | undefined;
}
/**
 * Arquivo do storage como stream web, com tipo e tamanho (repasse do conteúdo por uma rota do app).
 * `range` (cabeçalho `Range`) devolve só o trecho pedido — necessário para o `Range` das mídias.
 */
declare const getFileObject: (key: string, options?: {
    range?: string;
}) => Promise<StoredFile>;
/**
 * Cópia server-side (não transfere o conteúdo pela rede do app). Promove um objeto temporário à
 * chave definitiva depois do envio direto do navegador.
 */
declare const copyFile: (fromKey: string, toKey: string) => Promise<void>;
/** Remove o objeto. Usada na limpeza de temporários e na exclusão de anexos. */
declare const deleteFile: (key: string) => Promise<void>;
/**
 * Metadados do arquivo. Cloudflare pode converter HEAD em GET para extensões cacheáveis
 * com cache frio, invalidando a assinatura SigV4 (que inclui o método). Em 403, tenta um GET
 * autenticado e fecha o stream imediatamente, sem consumir o arquivo nem carregá-lo em memória.
 * Não usa Range: proxies também podem alterar esses cabeçalhos. A autorização continua sendo
 * verificada pelo S3; se o GET falhar, seu erro é propagado, nunca se assume sucesso.
 */
declare const headFile: (key: string) => Promise<{
    contentType: string | undefined;
    contentLength: number | undefined;
    lastModified: Date | undefined;
}>;
/** Confirma que o bucket existe e que as credenciais têm acesso (teste de conexão). */
declare const checkBucket: () => Promise<{
    bucket: string;
}>;
declare const testStorage: IntegrationTester;
declare function storageS3Server(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;

export { type SignedUrlAudience, type StorageErrorInfo, type StorageErrorKind, type StoredFile, checkBucket, copyFile, deleteFile, getFileObject, getFileStream, getFileUrl, getSignedUrlExpiresIn, getUploadUrl, headFile, storageErrorInfo, storageS3Server, testStorage, uploadFile };
