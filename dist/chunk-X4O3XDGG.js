import { GITHUB_DEFAULT_API_URL, GITHUB_INTEGRATION_ID } from './chunk-7QQHGGXS.js';
import { defineIntegrationServer } from './chunk-WUBXSXG6.js';
import { fail, stepSignal, describeFetchError, warnResult } from './chunk-Z22ZR6DJ.js';
import { getIntegrationConfig } from './chunk-62TZ7HHC.js';

// src/integrations/github/server.ts
function githubHeaders(token, userAgent = "integracoes") {
  return { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": userAgent };
}
function githubApiBase(values) {
  return (values.apiUrl || GITHUB_DEFAULT_API_URL).replace(/\/+$/, "");
}
function createGithubTester(options = {}) {
  return async ({ emit, signal }) => {
    const config = await getIntegrationConfig(GITHUB_INTEGRATION_ID);
    if (!config.token) fail("Sem token: cadastre um token de acesso (PAT) em Campos privados");
    const base = githubApiBase(config);
    const headers = githubHeaders(config.token, options.userAgent);
    emit("step", `GET ${base}/user`);
    let res;
    try {
      res = await fetch(`${base}/user`, { headers, cache: "no-store", signal: stepSignal(signal, 2e4) });
    } catch (error) {
      fail(`N\xE3o foi poss\xEDvel conectar ao GitHub: ${describeFetchError(error)}`);
    }
    if (res.status === 401) fail("Token inv\xE1lido ou expirado");
    if (!res.ok) fail(`O GitHub respondeu HTTP ${res.status}`);
    const user = await res.json().catch(() => ({}));
    emit("success", `Conectado como ${user.name ? `${user.name} (@${user.login})` : `@${user.login ?? "?"}`}`);
    const warnings = [];
    const scopes = res.headers.get("x-oauth-scopes");
    if (scopes !== null) {
      if (!scopes.split(",").map((scope) => scope.trim()).some((scope) => scope === "repo" || scope === "public_repo")) {
        warnings.push("token sem escopo repo (n\xE3o fecha nem comenta issues)");
        emit("warn", `Escopos do token: ${scopes || "nenhum"} \u2014 falta "repo"`);
      } else {
        emit("success", `Escopos do token: ${scopes}`);
      }
    } else {
      emit("info", "Token fine-grained: confirme Issues (leitura e escrita), Contents e Pull requests (leitura) nos reposit\xF3rios vinculados");
    }
    emit("step", `GET ${base}/rate_limit`);
    const rate = await fetch(`${base}/rate_limit`, { headers, cache: "no-store", signal: stepSignal(signal, 2e4) }).catch(() => null);
    const core = rate?.ok ? (await rate.json().catch(() => ({}))).resources?.core : void 0;
    if (core?.limit) {
      emit(core.remaining && core.remaining > 100 ? "info" : "warn", `Limite de uso: ${core.remaining}/${core.limit} requisi\xE7\xF5es restantes nesta hora`);
      if ((core.remaining ?? 0) <= 100) warnings.push("limite de uso quase esgotado");
    }
    return warnings.length ? warnResult(`Conectado com restri\xE7\xE3o: ${warnings.join("; ")}`) : `Conectado como @${user.login ?? "?"}`;
  };
}
function githubServer(options = {}) {
  const { userAgent, ...extension } = options;
  return defineIntegrationServer({ id: GITHUB_INTEGRATION_ID, tester: createGithubTester({ userAgent }), ...extension });
}

export { createGithubTester, githubApiBase, githubHeaders, githubServer };
