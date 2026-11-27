let hooks = {};
export function configureIaServer(next) {
    hooks = next;
}
export function iaServerHooks() {
    return hooks;
}
