import { getIntegrationConfig } from "../../server/config.js";
import { defineIntegrationServer } from "../../server/adapter.js";
import { describeFetchError, fail, stepSignal, warnResult } from "../../server/tester.js";
import { GITHUB_DEFAULT_API_URL, GITHUB_INTEGRATION_ID } from "./index.js";
/** Cabeçalhos da API REST do GitHub com o token da integração. `userAgent`: nome do app consumidor. */
export function githubHeaders(token, userAgent = "integracoes") {
    return { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": userAgent };
}
/** URL base da API (sem barra final). */
export function githubApiBase(values) {
    return (values.apiUrl || GITHUB_DEFAULT_API_URL).replace(/\/+$/, "");
}
/** Teste de conexão: token válido (GET /user), escopos, limite de uso. */
export function createGithubTester(options = {}) {
    return async ({ emit, signal }) => {
        const config = await getIntegrationConfig(GITHUB_INTEGRATION_ID);
        if (!config.token)
            fail("Sem token: cadastre um token de acesso (PAT) em Campos privados");
        const base = githubApiBase(config);
        const headers = githubHeaders(config.token, options.userAgent);
        emit("step", `GET ${base}/user`);
        let res;
        try {
            res = await fetch(`${base}/user`, { headers, cache: "no-store", signal: stepSignal(signal, 20_000) });
        }
        catch (error) {
            fail(`Não foi possível conectar ao GitHub: ${describeFetchError(error)}`);
        }
        if (res.status === 401)
            fail("Token inválido ou expirado");
        if (!res.ok)
            fail(`O GitHub respondeu HTTP ${res.status}`);
        const user = (await res.json().catch(() => ({})));
        emit("success", `Conectado como ${user.name ? `${user.name} (@${user.login})` : `@${user.login ?? "?"}`}`);
        const warnings = [];
        const scopes = res.headers.get("x-oauth-scopes");
        if (scopes !== null) {
            // Token clássico: os escopos vêm no cabeçalho.
            if (!scopes.split(",").map((scope) => scope.trim()).some((scope) => scope === "repo" || scope === "public_repo")) {
                warnings.push("token sem escopo repo (não fecha nem comenta issues)");
                emit("warn", `Escopos do token: ${scopes || "nenhum"} — falta "repo"`);
            }
            else {
                emit("success", `Escopos do token: ${scopes}`);
            }
        }
        else {
            emit("info", "Token fine-grained: confirme Issues (leitura e escrita), Contents e Pull requests (leitura) nos repositórios vinculados");
        }
        emit("step", `GET ${base}/rate_limit`);
        const rate = await fetch(`${base}/rate_limit`, { headers, cache: "no-store", signal: stepSignal(signal, 20_000) }).catch(() => null);
        const core = rate?.ok ? (await rate.json().catch(() => ({}))).resources?.core : undefined;
        if (core?.limit) {
            emit(core.remaining && core.remaining > 100 ? "info" : "warn", `Limite de uso: ${core.remaining}/${core.limit} requisições restantes nesta hora`);
            if ((core.remaining ?? 0) <= 100)
                warnings.push("limite de uso quase esgotado");
        }
        return warnings.length ? warnResult(`Conectado com restrição: ${warnings.join("; ")}`) : `Conectado como @${user.login ?? "?"}`;
    };
}
export function githubServer(options = {}) {
    const { userAgent, ...extension } = options;
    return defineIntegrationServer({ id: GITHUB_INTEGRATION_ID, tester: createGithubTester({ userAgent }), ...extension });
}
