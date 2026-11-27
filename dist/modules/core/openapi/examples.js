// src/core/openapi/examples.ts
var MAX_DEPTH = 6;
function resolveSchema(node, schemas) {
  let current = node;
  const seen = /* @__PURE__ */ new Set();
  while (current?.ref) {
    if (seen.has(current.ref)) return void 0;
    seen.add(current.ref);
    const target = schemas[current.ref];
    if (!target) return void 0;
    const { ref: _ref, ...local } = current;
    current = { ...target, ...local };
  }
  return current;
}
function exampleForFormat(format) {
  switch (format) {
    case "date":
      return "2026-01-31";
    case "date-time":
      return "2026-01-31T12:00:00Z";
    case "time":
      return "12:00:00";
    case "email":
      return "usuario@exemplo.com";
    case "uuid":
      return "00000000-0000-4000-8000-000000000000";
    case "uri":
    case "url":
      return "https://exemplo.com";
    default:
      return "string";
  }
}
function buildExample(node, schemas, depth = 0, seen = /* @__PURE__ */ new Set()) {
  if (!node || depth > MAX_DEPTH) return void 0;
  if (node.ref) {
    if (seen.has(node.ref)) return void 0;
    return buildExample(resolveSchema(node, schemas), schemas, depth + 1, new Set(seen).add(node.ref));
  }
  if (node.example !== void 0) return node.example;
  if (node.default !== void 0) return node.default;
  if (node.enum && node.enum.length > 0) return node.enum[0];
  const alternative = node.oneOf?.[0] ?? node.anyOf?.[0];
  if (alternative && !node.properties) return buildExample(alternative, schemas, depth + 1, seen);
  const type = node.type?.split(" | ")[0];
  if (type === "object" || node.properties) {
    const result = {};
    for (const [key, child] of Object.entries(node.properties ?? {})) {
      const resolved = resolveSchema(child, schemas);
      if (resolved?.readOnly) continue;
      const value = buildExample(child, schemas, depth + 1, seen);
      if (value !== void 0) result[key] = value;
    }
    return result;
  }
  if (type === "array") {
    const item = buildExample(node.items, schemas, depth + 1, seen);
    return item === void 0 ? [] : [item];
  }
  if (type === "integer") return node.minimum ?? 0;
  if (type === "number") return node.minimum ?? 0;
  if (type === "boolean") return false;
  if (type === "string") return exampleForFormat(node.format);
  if (type === "null") return null;
  return void 0;
}
function initialBodyText(example, schema, schemas) {
  const value = example !== void 0 ? example : buildExample(schema, schemas);
  if (value === void 0) return "";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}
function initialParameterValue(param, schemas) {
  const schema = resolveSchema(param.schema, schemas);
  const value = param.example ?? schema?.default;
  if (value === void 0 || value === null) return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}
function parameterKey(param) {
  return `${param.in}:${param.name}`;
}
function validateParameters(params, values, schemas) {
  const errors = {};
  for (const param of params) {
    const key = parameterKey(param);
    const value = (values[key] ?? "").trim();
    if (value === "") {
      if (param.required) errors[key] = "Obrigat\xF3rio";
      continue;
    }
    const schema = resolveSchema(param.schema, schemas);
    const type = schema?.type?.split(" | ")[0];
    if ((type === "integer" || type === "number") && !Number.isFinite(Number(value))) errors[key] = "Informe um n\xFAmero";
    else if (type === "integer" && !Number.isInteger(Number(value))) errors[key] = "Informe um n\xFAmero inteiro";
    else if (schema?.enum && schema.enum.length > 0 && !schema.enum.map(String).includes(value)) errors[key] = "Valor fora da lista permitida";
  }
  return errors;
}
function splitParameterValues(params, values) {
  const out = { path: {}, query: {}, headers: {} };
  for (const param of params) {
    const value = (values[parameterKey(param)] ?? "").trim();
    if (value === "") continue;
    if (param.in === "path") out.path[param.name] = value;
    else if (param.in === "query") out.query[param.name] = value;
    else out.headers[param.name] = value;
  }
  return out;
}
function jsonError(text) {
  if (text.trim() === "") return null;
  try {
    JSON.parse(text);
    return null;
  } catch (error) {
    return error instanceof Error ? `JSON inv\xE1lido: ${error.message}` : "JSON inv\xE1lido";
  }
}
function describeSchemaType(node) {
  if (!node) return "\u2014";
  if (node.ref) return node.ref;
  if (node.unresolved) return node.unresolved;
  const nullable = node.nullable ? " | null" : "";
  if (node.type === "array") return `array<${describeSchemaType(node.items)}>${nullable}`;
  if (node.oneOf) return `${node.oneOf.map(describeSchemaType).join(" | ")}${nullable}`;
  if (node.anyOf) return `${node.anyOf.map(describeSchemaType).join(" | ")}${nullable}`;
  const base = node.type ?? (node.properties ? "object" : "any");
  return `${base}${node.format ? ` (${node.format})` : ""}${nullable}`;
}

export { buildExample, describeSchemaType, initialBodyText, initialParameterValue, jsonError, parameterKey, resolveSchema, splitParameterValues, validateParameters };
