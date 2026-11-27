import { OpenCode } from "@opencode/client";
import { AiProviderError } from "./errors.js";
import { getOpencodeConnection } from "./opencode.js";
export async function getOpencodeClient(connection) {
    const conn = connection ?? (await getOpencodeConnection());
    const { Accept: _accept, ...headers } = conn.headers;
    void _accept;
    return OpenCode.make({ baseUrl: conn.baseUrl, headers });
}
const sleep = (ms, signal) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(signal.reason instanceof Error ? signal.reason : new Error("Operação cancelada"));
    }, { once: true });
});
/**
 * Executa um comando na máquina do OpenCode (no diretório informado) e espera terminar. Usado nos
 * testes da central (git, gh, docker) — nunca com texto vindo de terceiros.
 */
export async function runOpencodeShell(client, directory, command, options = {}) {
    const timeoutMs = options.timeoutMs ?? 30_000;
    const location = { directory };
    let created;
    try {
        created = await client.shell.create({ location, command, timeout: timeoutMs }, { signal: options.signal });
    }
    catch (error) {
        throw new AiProviderError(`Não foi possível executar comandos no OpenCode: ${error instanceof Error ? error.message : String(error)}`);
    }
    const id = created.data.id;
    const deadline = Date.now() + timeoutMs + 5_000;
    let info = created.data;
    try {
        while (info.status === "running" && Date.now() < deadline) {
            await sleep(400, options.signal);
            info = (await client.shell.get({ id, location }, { signal: options.signal })).data;
        }
        const output = await client.shell.output({ id, location, limit: 20_000 }, { signal: options.signal }).catch(() => null);
        return { exitCode: typeof info.exit === "number" ? info.exit : null, status: info.status, output: output?.data.output.trim() ?? "" };
    }
    finally {
        await client.shell.remove({ id, location }).catch(() => undefined);
    }
}
