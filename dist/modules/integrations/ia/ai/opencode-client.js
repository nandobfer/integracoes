import { getOpencodeConnection } from '../../../../chunk-Z4JIQ42T.js';
import '../../../../chunk-LSX6M6FI.js';
import { AiProviderError } from '../../../../chunk-FH4HXNFN.js';
import '../../../../chunk-F4GPHRGW.js';
import '../../../../chunk-62TZ7HHC.js';
import '../../../../chunk-3I6XUUYS.js';
import '../../../../chunk-OACSSSDB.js';
import '../../../../chunk-UWQZKCPX.js';
import '../../../../chunk-UXG6YCBH.js';
import '../../../../chunk-WN4Q32RQ.js';
import '../../../../chunk-2TOXMUPB.js';
import '../../../../chunk-MIQ6VNEW.js';
import { OpenCode } from '@opencode/client';

async function getOpencodeClient(connection) {
  const conn = connection ?? await getOpencodeConnection();
  const { Accept: _accept, ...headers } = conn.headers;
  return OpenCode.make({ baseUrl: conn.baseUrl, headers });
}
var sleep = (ms, signal) => new Promise((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener(
    "abort",
    () => {
      clearTimeout(timer);
      reject(signal.reason instanceof Error ? signal.reason : new Error("Opera\xE7\xE3o cancelada"));
    },
    { once: true }
  );
});
async function runOpencodeShell(client, directory, command, options = {}) {
  const timeoutMs = options.timeoutMs ?? 3e4;
  const location = { directory };
  let created;
  try {
    created = await client.shell.create({ location, command, timeout: timeoutMs }, { signal: options.signal });
  } catch (error) {
    throw new AiProviderError(`N\xE3o foi poss\xEDvel executar comandos no OpenCode: ${error instanceof Error ? error.message : String(error)}`);
  }
  const id = created.data.id;
  const deadline = Date.now() + timeoutMs + 5e3;
  let info = created.data;
  try {
    while (info.status === "running" && Date.now() < deadline) {
      await sleep(400, options.signal);
      info = (await client.shell.get({ id, location }, { signal: options.signal })).data;
    }
    const output = await client.shell.output({ id, location, limit: 2e4 }, { signal: options.signal }).catch(() => null);
    return { exitCode: typeof info.exit === "number" ? info.exit : null, status: info.status, output: output?.data.output.trim() ?? "" };
  } finally {
    await client.shell.remove({ id, location }).catch(() => void 0);
  }
}

export { getOpencodeClient, runOpencodeShell };
