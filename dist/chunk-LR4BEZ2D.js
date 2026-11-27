// src/core/openapi/types.ts
var HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head", "options"];
var MUTATING_METHODS = ["post", "put", "patch", "delete"];
function isMutatingMethod(method) {
  return MUTATING_METHODS.includes(method);
}
var UNTAGGED = "Outros";

export { HTTP_METHODS, MUTATING_METHODS, UNTAGGED, isMutatingMethod };
