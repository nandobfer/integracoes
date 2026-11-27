import { HTTP_METHODS, UNTAGGED } from './chunk-LR4BEZ2D.js';

// src/server/openapi/parser.ts
var OpenApiSpecError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "OpenApiSpecError";
  }
};
var SCHEMA_REF_PREFIX = "#/components/schemas/";
var MAX_ALLOF_DEPTH = 8;
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function str(value) {
  return typeof value === "string" && value.trim() !== "" ? value : void 0;
}
function resolvePointer(doc, ref) {
  if (!ref.startsWith("#/")) return void 0;
  let current = doc;
  for (const raw of ref.slice(2).split("/")) {
    const key = decodeURIComponent(raw).replace(/~1/g, "/").replace(/~0/g, "~");
    if (!isObject(current) && !Array.isArray(current)) return void 0;
    current = current[key];
    if (current === void 0) return void 0;
  }
  return current;
}
function deref(doc, value, seen = /* @__PURE__ */ new Set()) {
  let current = value;
  while (isObject(current) && typeof current.$ref === "string") {
    const ref = current.$ref;
    if (seen.has(ref)) return void 0;
    seen.add(ref);
    current = resolvePointer(doc, ref);
  }
  return isObject(current) ? current : void 0;
}
function schemaNameFromRef(ref) {
  return ref.startsWith(SCHEMA_REF_PREFIX) ? decodeURIComponent(ref.slice(SCHEMA_REF_PREFIX.length)).replace(/~1/g, "/").replace(/~0/g, "~") : void 0;
}
function typeOf(raw) {
  if (Array.isArray(raw.type)) {
    const types = raw.type.filter((t) => typeof t === "string");
    const nonNull = types.filter((t) => t !== "null");
    return { type: nonNull.length === 1 ? nonNull[0] : nonNull.join(" | ") || void 0, nullable: types.includes("null") || void 0 };
  }
  return { type: str(raw.type), nullable: raw.nullable === true || void 0 };
}
function numberOr(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function normalizeSchema(doc, raw, depth = 0, allOfSeen = /* @__PURE__ */ new Set()) {
  if (!isObject(raw)) return {};
  if (typeof raw.$ref === "string") {
    const name = schemaNameFromRef(raw.$ref);
    if (name) return { ref: name };
    const target = raw.$ref.startsWith("#/") ? resolvePointer(doc, raw.$ref) : void 0;
    if (target === void 0 || depth > MAX_ALLOF_DEPTH) return { unresolved: raw.$ref };
    return normalizeSchema(doc, target, depth + 1, allOfSeen);
  }
  const { type, nullable } = typeOf(raw);
  const node = {
    title: str(raw.title),
    type,
    format: str(raw.format),
    description: str(raw.description),
    nullable,
    enum: Array.isArray(raw.enum) ? raw.enum : void 0,
    default: raw.default,
    example: raw.example !== void 0 ? raw.example : Array.isArray(raw.examples) ? raw.examples[0] : void 0,
    deprecated: raw.deprecated === true || void 0,
    readOnly: raw.readOnly === true || void 0,
    writeOnly: raw.writeOnly === true || void 0,
    minimum: numberOr(raw.minimum),
    maximum: numberOr(raw.maximum),
    minLength: numberOr(raw.minLength),
    maxLength: numberOr(raw.maxLength),
    pattern: str(raw.pattern)
  };
  if (raw.const !== void 0 && node.enum === void 0) node.enum = [raw.const];
  if (isObject(raw.properties)) {
    node.properties = {};
    for (const [key, value] of Object.entries(raw.properties)) node.properties[key] = normalizeSchema(doc, value, depth + 1, allOfSeen);
  }
  if (Array.isArray(raw.required)) node.required = raw.required.filter((r) => typeof r === "string");
  if (raw.items !== void 0) node.items = normalizeSchema(doc, raw.items, depth + 1, allOfSeen);
  if (typeof raw.additionalProperties === "boolean") node.additionalProperties = raw.additionalProperties;
  else if (isObject(raw.additionalProperties)) node.additionalProperties = normalizeSchema(doc, raw.additionalProperties, depth + 1, allOfSeen);
  if (Array.isArray(raw.oneOf)) node.oneOf = raw.oneOf.map((s) => normalizeSchema(doc, s, depth + 1, allOfSeen));
  if (Array.isArray(raw.anyOf)) {
    const alternatives = raw.anyOf.filter((s) => !(isObject(s) && s.type === "null"));
    if (alternatives.length < raw.anyOf.length) node.nullable = true;
    if (alternatives.length === 1 && !node.type && !node.properties) {
      const single = normalizeSchema(doc, alternatives[0], depth + 1, allOfSeen);
      Object.assign(node, { ...single, ...stripUndefined(node), ref: single.ref });
    } else if (alternatives.length > 0) {
      node.anyOf = alternatives.map((s) => normalizeSchema(doc, s, depth + 1, allOfSeen));
    }
  }
  if (Array.isArray(raw.allOf)) mergeAllOf(doc, node, raw.allOf, depth, allOfSeen);
  return stripUndefined(node);
}
function stripUndefined(value) {
  for (const key of Object.keys(value)) if (value[key] === void 0) delete value[key];
  return value;
}
function mergeAllOf(doc, node, members, depth, seen) {
  for (const member of members) {
    let raw = member;
    if (isObject(member) && typeof member.$ref === "string") {
      if (seen.has(member.$ref) || depth > MAX_ALLOF_DEPTH) {
        node.circular = true;
        continue;
      }
      raw = resolvePointer(doc, member.$ref);
      if (raw === void 0) {
        node.unresolved = member.$ref;
        continue;
      }
      seen = new Set(seen).add(member.$ref);
    }
    const part = normalizeSchema(doc, raw, depth + 1, seen);
    if (part.properties) node.properties = { ...node.properties ?? {}, ...part.properties };
    if (part.required) node.required = Array.from(/* @__PURE__ */ new Set([...node.required ?? [], ...part.required]));
    node.type ??= part.type ?? (part.properties ? "object" : void 0);
    node.description ??= part.description;
    node.title ??= part.title;
    node.format ??= part.format;
    node.enum ??= part.enum;
    node.items ??= part.items;
    if (part.ref && !part.properties && members.length === 1) node.ref = part.ref;
  }
}
function normalizeParameter(doc, raw) {
  const param = deref(doc, raw);
  if (!param) return null;
  const name = str(param.name);
  const location = param.in;
  if (!name || location !== "path" && location !== "query" && location !== "header") return null;
  let schema = normalizeSchema(doc, param.schema);
  if (!param.schema && isObject(param.content)) {
    const first = Object.values(param.content)[0];
    if (isObject(first)) schema = normalizeSchema(doc, first.schema);
  }
  return stripUndefined({
    name,
    in: location,
    required: location === "path" ? true : param.required === true,
    description: str(param.description),
    deprecated: param.deprecated === true || void 0,
    schema,
    example: param.example !== void 0 ? param.example : firstExampleValue(doc, param.examples)
  });
}
function firstExampleValue(doc, examples) {
  if (!isObject(examples)) return void 0;
  const first = deref(doc, Object.values(examples)[0]);
  return first?.value;
}
function pickContentType(types) {
  return types.find((t) => t.toLowerCase().split(";")[0].trim() === "application/json") ?? types.find((t) => /\+json\b/i.test(t)) ?? types[0];
}
function normalizeRequestBody(doc, raw) {
  const body = deref(doc, raw);
  if (!body || !isObject(body.content)) return void 0;
  const contentTypes = Object.keys(body.content);
  const contentType = pickContentType(contentTypes);
  if (!contentType) return void 0;
  const media = body.content[contentType];
  const mediaObj = isObject(media) ? media : {};
  return stripUndefined({
    required: body.required === true,
    description: str(body.description),
    contentType,
    contentTypes,
    schema: mediaObj.schema !== void 0 ? normalizeSchema(doc, mediaObj.schema) : void 0,
    example: mediaObj.example !== void 0 ? mediaObj.example : firstExampleValue(doc, mediaObj.examples)
  });
}
function normalizeResponses(doc, raw) {
  if (!isObject(raw)) return [];
  return Object.entries(raw).map(([status, value]) => {
    const response = deref(doc, value);
    if (!response) return { status };
    const types = isObject(response.content) ? Object.keys(response.content) : [];
    const contentType = pickContentType(types);
    const media = contentType && isObject(response.content) ? response.content[contentType] : void 0;
    return stripUndefined({
      status,
      description: str(response.description),
      contentType,
      schema: isObject(media) && media.schema !== void 0 ? normalizeSchema(doc, media.schema) : void 0
    });
  }).sort((a, b) => a.status.localeCompare(b.status));
}
function isSecured(security) {
  return Array.isArray(security) && security.some((req) => isObject(req) && Object.keys(req).length > 0);
}
function operationKey(method, path) {
  return `${method.toUpperCase()} ${path}`;
}
function parseOpenApiSpec(input) {
  if (!isObject(input)) throw new OpenApiSpecError("A URL n\xE3o publica uma especifica\xE7\xE3o OpenAPI 3.x (JSON inv\xE1lido)");
  if (typeof input.swagger === "string") {
    throw new OpenApiSpecError(`A especifica\xE7\xE3o \xE9 Swagger ${input.swagger}; apenas OpenAPI 3.x \xE9 aceito`);
  }
  const version = str(input.openapi);
  if (!version || !/^3\.\d+/.test(version)) {
    throw new OpenApiSpecError("A URL n\xE3o publica uma especifica\xE7\xE3o OpenAPI 3.x");
  }
  const doc = input;
  const info = isObject(doc.info) ? doc.info : {};
  const paths = isObject(doc.paths) ? doc.paths : {};
  const operations = [];
  for (const [path, rawItem] of Object.entries(paths)) {
    const item = deref(doc, rawItem);
    if (!item) continue;
    const shared = Array.isArray(item.parameters) ? item.parameters : [];
    for (const method of HTTP_METHODS) {
      const op = item[method];
      if (!isObject(op)) continue;
      const byKey = /* @__PURE__ */ new Map();
      for (const raw of [...shared, ...Array.isArray(op.parameters) ? op.parameters : []]) {
        const param = normalizeParameter(doc, raw);
        if (param) byKey.set(`${param.in}:${param.name}`, param);
      }
      const tags2 = Array.isArray(op.tags) ? op.tags.filter((t) => typeof t === "string" && t.trim() !== "") : [];
      operations.push(
        stripUndefined({
          key: operationKey(method, path),
          operationId: str(op.operationId),
          method,
          path,
          summary: str(op.summary),
          description: str(op.description),
          deprecated: op.deprecated === true,
          tags: tags2.length > 0 ? tags2 : [UNTAGGED],
          parameters: Array.from(byKey.values()),
          requestBody: normalizeRequestBody(doc, op.requestBody),
          responses: normalizeResponses(doc, op.responses),
          secured: isSecured(op.security !== void 0 ? op.security : doc.security)
        })
      );
    }
  }
  const declared = Array.isArray(doc.tags) ? doc.tags.filter(isObject) : [];
  const groups = /* @__PURE__ */ new Map();
  for (const tag of declared) {
    const name = str(tag.name);
    if (name && !groups.has(name)) groups.set(name, stripUndefined({ name, description: str(tag.description), operations: [] }));
  }
  for (const op of operations) {
    for (const tag of op.tags) {
      if (!groups.has(tag)) groups.set(tag, { name: tag, operations: [] });
      groups.get(tag).operations.push(op.key);
    }
  }
  const tags = Array.from(groups.values()).filter((group) => group.operations.length > 0);
  tags.sort((a, b) => Number(a.name === UNTAGGED) - Number(b.name === UNTAGGED));
  const schemas = {};
  const components = isObject(doc.components) ? doc.components : {};
  if (isObject(components.schemas)) {
    for (const [name, raw] of Object.entries(components.schemas)) {
      schemas[name] = normalizeSchema(doc, raw, 0, /* @__PURE__ */ new Set([`${SCHEMA_REF_PREFIX}${name}`]));
    }
  }
  const servers = Array.isArray(doc.servers) ? doc.servers.map((s) => isObject(s) ? str(s.url) : void 0).filter((u) => Boolean(u)) : [];
  return {
    openapi: version,
    info: stripUndefined({
      title: str(info.title) ?? "API",
      version: str(info.version) ?? "",
      description: str(info.description)
    }),
    servers,
    tags,
    operations,
    schemas
  };
}

export { OpenApiSpecError, normalizeSchema, operationKey, parseOpenApiSpec, pickContentType, resolvePointer, schemaNameFromRef };
