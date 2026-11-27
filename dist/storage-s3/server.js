import { STORAGE_S3_INTEGRATION_ID } from '../chunk-O4RD6XIQ.js';
import { integrationDebug } from '../chunk-PW23QMKS.js';
import { defineIntegrationServer } from '../chunk-BOC7MDQ3.js';
import { fail, describeFetchError } from '../chunk-T6H7PMPJ.js';
import { getIntegration, getIntegrationConfig } from '../chunk-6UWZWFFF.js';
import '../chunk-FNJARSFE.js';
import '../chunk-3XECGDTX.js';
import '../chunk-TKNWVJ6Q.js';
import '../chunk-LY27AQUQ.js';
import '../chunk-W2OY6UOL.js';
import '../chunk-572SWGSS.js';
import { PutObjectCommand, GetObjectCommand, CopyObjectCommand, DeleteObjectCommand, HeadObjectCommand, HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

var dbg = integrationDebug(STORAGE_S3_INTEGRATION_ID);
var STORAGE_NOT_FOUND_CODES = /* @__PURE__ */ new Set(["NotFound", "NoSuchKey"]);
var STORAGE_FORBIDDEN_CODES = /* @__PURE__ */ new Set(["AccessDenied", "InvalidAccessKeyId", "SignatureDoesNotMatch", "ExpiredToken", "AuthorizationHeaderMalformed"]);
var STORAGE_CONFIG_CODES = /* @__PURE__ */ new Set(["NoSuchBucket"]);
function storageErrorInfo(error) {
  const candidate = error;
  const code = typeof candidate?.name === "string" ? candidate.name : typeof candidate?.Code === "string" ? candidate.Code : null;
  const httpStatus = typeof candidate?.$metadata?.httpStatusCode === "number" ? candidate.$metadata.httpStatusCode : null;
  const notFound = httpStatus === 404 || code !== null && STORAGE_NOT_FOUND_CODES.has(code);
  const misconfigured = code !== null && STORAGE_CONFIG_CODES.has(code);
  const forbidden = !notFound && !misconfigured && (httpStatus === 401 || httpStatus === 403 || code !== null && STORAGE_FORBIDDEN_CODES.has(code));
  return { kind: notFound && !misconfigured ? "not_found" : forbidden ? "forbidden" : "unavailable", httpStatus, code };
}
var cached = null;
function splitPublicEndpoint(endpoint) {
  const url = new URL(endpoint);
  return { origin: url.origin, prefix: url.pathname.replace(/\/+$/, "") };
}
function withPublicPrefix(signed, prefix) {
  if (!prefix) return signed;
  const url = new URL(signed);
  url.pathname = `${prefix}${url.pathname}`;
  return url.toString();
}
var makeClient = (endpoint, region, accessKeyId, secretAccessKey) => new S3Client({
  region,
  endpoint,
  credentials: { accessKeyId, secretAccessKey },
  forcePathStyle: true
  /* MinIO */
});
async function getStorage(audience = "server") {
  const { values, version } = await getIntegration(STORAGE_S3_INTEGRATION_ID);
  if (!values.accessKey || !values.secretKey || !values.endpoint) {
    dbg.error("Storage S3 sem endpoint ou credenciais configurados");
    throw new Error("S3 Client not initialized");
  }
  if (cached?.version !== version) {
    const publicEndpoint = values.publicEndpoint?.trim() || values.endpoint;
    dbg.step("Criando cliente S3", { endpoint: values.endpoint, publicEndpoint, region: values.region, bucket: values.bucket });
    const client = makeClient(values.endpoint, values.region, values.accessKey, values.secretKey);
    const { origin, prefix } = splitPublicEndpoint(publicEndpoint);
    cached = {
      version,
      client,
      // Assinar não acessa a rede: o cliente público só gera URLs com o host do navegador.
      publicClient: publicEndpoint === values.endpoint ? client : makeClient(origin, values.region, values.accessKey, values.secretKey),
      publicPrefix: publicEndpoint === values.endpoint ? "" : prefix
    };
  }
  return {
    client: audience === "browser" ? cached.publicClient : cached.client,
    bucket: values.bucket,
    expiresIn: values.signedUrlExpiresSeconds,
    prefix: audience === "browser" ? cached.publicPrefix : ""
  };
}
var getSignedUrlExpiresIn = async () => (await getIntegration(STORAGE_S3_INTEGRATION_ID)).values.signedUrlExpiresSeconds;
var uploadFile = async (key, body, mimeType) => {
  const { client, bucket } = await getStorage();
  dbg.request("Upload de arquivo", { bucket, key, mimeType });
  try {
    const result = await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: mimeType
      })
    );
    dbg.success("Upload conclu\xEDdo", { key, etag: result.ETag });
    return result;
  } catch (error) {
    dbg.error("Falha no upload", error, { key });
    throw error;
  }
};
var getFileUrl = async (key, options = {}) => {
  const audience = options.audience ?? "browser";
  const storage = await getStorage(audience);
  const { client, bucket, prefix } = storage;
  const expiresIn = options.expiresIn ?? storage.expiresIn;
  dbg.step("Gerando URL assinada", { bucket, key, expiresIn, audience });
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
    ...options.downloadName ? { ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(options.downloadName)}` } : {}
  });
  return withPublicPrefix(await getSignedUrl(client, command, { expiresIn }), prefix);
};
var getUploadUrl = async (key, mimeType, expiresIn = 600, audience = "browser") => {
  const { client, bucket, prefix } = await getStorage(audience);
  dbg.step("Gerando URL assinada de upload", { bucket, key, mimeType, expiresIn, audience });
  return withPublicPrefix(await getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: mimeType }), { expiresIn }), prefix);
};
var getFileStream = async (key) => {
  const { client, bucket } = await getStorage();
  dbg.request("Leitura de arquivo", { bucket, key });
  try {
    const response = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key
      })
    );
    dbg.response("Arquivo lido", { key, contentType: response.ContentType, contentLength: response.ContentLength });
    return response.Body;
  } catch (error) {
    dbg.error("Falha ao ler arquivo", error, { key });
    throw error;
  }
};
var getFileObject = async (key, options = {}) => {
  const { client, bucket } = await getStorage();
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key, ...options.range ? { Range: options.range } : {} }));
  const body = response.Body;
  return {
    body: body?.transformToWebStream?.() ?? null,
    contentType: response.ContentType,
    contentLength: response.ContentLength,
    lastModified: response.LastModified,
    contentRange: response.ContentRange,
    acceptRanges: response.AcceptRanges,
    etag: response.ETag
  };
};
var copyFile = async (fromKey, toKey) => {
  const { client, bucket } = await getStorage();
  dbg.request("C\xF3pia de arquivo", { bucket, fromKey, toKey });
  try {
    await client.send(new CopyObjectCommand({ Bucket: bucket, Key: toKey, CopySource: `${bucket}/${fromKey}` }));
    dbg.success("C\xF3pia conclu\xEDda", { toKey });
  } catch (error) {
    dbg.error("Falha na c\xF3pia", error, { fromKey, toKey });
    throw error;
  }
};
var deleteFile = async (key) => {
  const { client, bucket } = await getStorage();
  dbg.request("Remo\xE7\xE3o de arquivo", { bucket, key });
  try {
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    dbg.success("Arquivo removido", { key });
  } catch (error) {
    dbg.error("Falha ao remover arquivo", error, { key });
    throw error;
  }
};
var headFile = async (key) => {
  const { client, bucket } = await getStorage();
  try {
    const response = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return { contentType: response.ContentType, contentLength: response.ContentLength, lastModified: response.LastModified };
  } catch (error) {
    if (storageErrorInfo(error).httpStatus !== 403) throw error;
    dbg.step("HEAD recusado; conferindo metadados com GET autenticado", { bucket, key });
    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const body = response.Body;
    if (body?.destroy) body.destroy();
    else if (body?.cancel) await body.cancel();
    return { contentType: response.ContentType, contentLength: response.ContentLength, lastModified: response.LastModified };
  }
};
var checkBucket = async () => {
  const { client, bucket } = await getStorage();
  await client.send(new HeadBucketCommand({ Bucket: bucket }));
  return { bucket };
};
var testStorage = async ({ emit }) => {
  const config = await getIntegrationConfig(STORAGE_S3_INTEGRATION_ID);
  if (!config.endpoint || !config.accessKey || !config.secretKey) fail("Endpoint ou credenciais do Storage n\xE3o configurados");
  emit("step", `Verificando o bucket "${config.bucket}" em ${config.endpoint}`);
  try {
    await checkBucket();
  } catch (error) {
    fail(`Bucket inacess\xEDvel: ${describeFetchError(error)}`);
  }
  emit("success", `Bucket "${config.bucket}" acess\xEDvel`);
  return "Storage S3 acess\xEDvel";
};
function storageS3Server(extension = {}) {
  return defineIntegrationServer({ id: STORAGE_S3_INTEGRATION_ID, tester: testStorage, ...extension });
}

export { checkBucket, copyFile, deleteFile, getFileObject, getFileStream, getFileUrl, getSignedUrlExpiresIn, getUploadUrl, headFile, storageErrorInfo, storageS3Server, testStorage, uploadFile };
