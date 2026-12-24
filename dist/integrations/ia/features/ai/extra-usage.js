export function extraUsageOf(keys) {
    const on = keys.filter(({ enabled }) => enabled === true);
    if (on.length)
        return { state: "on", keys: on.map(({ name }) => name) };
    const unknown = keys.filter(({ enabled }) => enabled === null);
    return keys.length && !unknown.length ? { state: "off", keys: [] } : { state: "unknown", keys: unknown.map(({ name }) => name) };
}
