// src/server/tester.ts
function warnResult(message) {
  return { status: "warn", message };
}
var IntegrationTestError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "IntegrationTestError";
  }
};
function fail(message) {
  throw new IntegrationTestError(message);
}
function stepSignal(signal, ms = 1e4) {
  return AbortSignal.any([signal, AbortSignal.timeout(ms)]);
}
function describeFetchError(error) {
  if (error instanceof Error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") return "tempo limite excedido";
    const cause = error.cause;
    if (cause?.code) return `${cause.code}${cause.message ? ` (${cause.message})` : ""}`;
    return error.message;
  }
  return String(error);
}

export { IntegrationTestError, describeFetchError, fail, stepSignal, warnResult };
