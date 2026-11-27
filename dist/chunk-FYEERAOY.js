// src/core/registry.ts
var DEFAULT_INTEGRATIONS_BASE_PATH = "/integracoes";
function trimSlashes(value) {
  return value.replace(/^\/+|\/+$/g, "");
}
function createIntegrationRegistry(options) {
  const basePath = `/${trimSlashes(options.basePath ?? DEFAULT_INTEGRATIONS_BASE_PATH)}`;
  const all = options.integrations;
  const seen = /* @__PURE__ */ new Set();
  for (const def of all) {
    if (seen.has(def.id)) throw new Error(`Integra\xE7\xE3o duplicada no registro: ${def.id}`);
    seen.add(def.id);
  }
  const active = all.filter((def) => def.status !== "in-development");
  const byId = new Map(active.map((def) => [def.id, def]));
  const relative = (def) => trimSlashes(def.path ?? def.id);
  const byPath = [...active].sort((a, b) => relative(b).split("/").length - relative(a).split("/").length);
  const registry = {
    basePath,
    all: () => active,
    inDevelopment: () => all.filter((def) => def.status === "in-development"),
    get: (id) => byId.get(id),
    require(id) {
      const def = byId.get(id);
      if (!def) throw new Error(`Integra\xE7\xE3o desconhecida: ${id}`);
      return def;
    },
    has: (id) => byId.has(id),
    topLevel: () => active.filter((def) => !def.parent),
    children: (parentId) => active.filter((def) => def.parent === parentId),
    path(id) {
      const def = byId.get(id);
      return `${basePath}/${def ? relative(def) : id}`;
    },
    hasCustomPath(id) {
      const def = byId.get(id);
      return def?.path !== void 0 && relative(def) !== def.id;
    },
    match(slug) {
      const segments = slug.filter(Boolean);
      if (segments.length === 0) return { kind: "list" };
      const joined = segments.join("/");
      for (const def of active) {
        for (const legacy of def.legacyPaths ?? []) {
          const prefix = trimSlashes(legacy);
          if (joined === prefix || joined.startsWith(`${prefix}/`)) {
            const rest = joined.slice(prefix.length);
            return { kind: "redirect", to: `${basePath}/${relative(def)}${rest}` };
          }
        }
      }
      for (const def of byPath) {
        const prefix = relative(def);
        if (joined === prefix || joined.startsWith(`${prefix}/`)) {
          return { kind: "integration", id: def.id, rest: joined === prefix ? [] : joined.slice(prefix.length + 1).split("/") };
        }
      }
      const byOwnId = byId.get(segments[0]);
      if (byOwnId && relative(byOwnId) !== byOwnId.id) {
        return { kind: "redirect", to: `${basePath}/${relative(byOwnId)}${segments.length > 1 ? `/${segments.slice(1).join("/")}` : ""}` };
      }
      return null;
    },
    cronJobs() {
      const seenJobs = /* @__PURE__ */ new Set();
      return active.flatMap((def) => def.cronJobs ?? []).filter((item) => seenJobs.has(item.job.id) ? false : (seenJobs.add(item.job.id), true));
    },
    cronJobCapabilities(jobId) {
      const declarations = active.flatMap((def) => def.cronJobs ?? []).filter((item) => item.job.id === jobId);
      return Object.assign({}, ...declarations.map((item) => item.capabilities ?? {}));
    },
    withDynamic(extra) {
      if (extra.length === 0) return registry;
      return createIntegrationRegistry({ basePath, integrations: [...all, ...extra.filter((def) => !seen.has(def.id))] });
    }
  };
  return registry;
}

export { DEFAULT_INTEGRATIONS_BASE_PATH, createIntegrationRegistry };
