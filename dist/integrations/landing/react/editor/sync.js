import { applyLandingOps } from "../../document/ops.js";
import { firstIssueMessage, landingDocumentSchemas } from "../../document/schema.js";
export const LANDING_SAVE_DELAY_MS = 800;
const statusOf = (error) => error?.response?.status;
const messageOf = (error, fallback) => {
    const data = error?.response?.data;
    return typeof data?.error === "string" && data.error ? data.error : fallback;
};
export class LandingDraftSync {
    model;
    transport;
    clientId;
    callbacks;
    server;
    pending = [];
    inflight = null;
    confirmPending = false;
    status = "salvo";
    error = null;
    snapshot;
    listeners = new Set();
    timer = null;
    refetchTimer = null;
    disposed = false;
    constructor(model, transport, clientId, initial, callbacks) {
        this.model = model;
        this.transport = transport;
        this.clientId = clientId;
        this.callbacks = callbacks;
        this.server = { doc: initial.documento, revisao: initial.revisao };
        this.snapshot = { doc: initial.documento, revisao: initial.revisao, status: "salvo", error: null };
    }
    subscribe = (listener) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };
    getSnapshot = () => this.snapshot;
    emit() {
        this.snapshot = { doc: this.compute(), revisao: this.server.revisao, status: this.status, error: this.error };
        for (const listener of this.listeners)
            listener();
    }
    /** Servidor + fila; operação que deixou de valer (elemento removido por outra pessoa) sai da fila. */
    compute() {
        let doc = this.server.doc;
        for (const queued of this.inflight ?? []) {
            try {
                doc = applyLandingOps(doc, [queued.op]);
            }
            catch {
                // Em voo: o servidor decide.
            }
        }
        const keep = [];
        for (const queued of this.pending) {
            try {
                doc = applyLandingOps(doc, [queued.op]);
                keep.push(queued);
            }
            catch {
                // A operação local perdeu o alvo (elemento removido por outra pessoa): some da fila.
            }
        }
        if (keep.length !== this.pending.length)
            this.pending = keep;
        return doc;
    }
    /** Documento resultante, se as operações valem (sem enfileirar). */
    preview(ops) {
        let doc;
        try {
            doc = applyLandingOps(this.snapshot.doc, ops);
        }
        catch (error) {
            return { ok: false, message: error instanceof Error ? error.message : "Não foi possível aplicar a alteração." };
        }
        const parsed = landingDocumentSchemas(this.model).document.safeParse(doc);
        return parsed.success ? { ok: true, doc } : { ok: false, message: firstIssueMessage(parsed.error) };
    }
    /**
     * Aplica operações na prévia e agenda a gravação. Inválidas voltam com a mensagem e NÃO entram na fila.
     * `key` agrupa a digitação de um campo; `confirm` grava na hora e registra no histórico.
     */
    apply(ops, options = {}) {
        const check = this.preview(ops);
        if (!check.ok)
            return check;
        const key = options.key ?? null;
        if (key && ops.length === 1) {
            const last = this.pending[this.pending.length - 1];
            if (last && last.key === key)
                this.pending[this.pending.length - 1] = { op: ops[0], key };
            else
                this.pending.push({ op: ops[0], key });
        }
        else
            this.pending.push(...ops.map((op) => ({ op, key: null })));
        if (options.confirm)
            this.confirmPending = true;
        if (this.status !== "erro")
            this.status = "pendente";
        this.emit();
        this.schedule(options.confirm ? 0 : LANDING_SAVE_DELAY_MS);
        return { ok: true };
    }
    schedule(delay) {
        if (this.timer)
            clearTimeout(this.timer);
        this.timer = setTimeout(() => void this.flush(), delay);
    }
    /** Envia a fila agora (também o "tentar novamente"). */
    async flush() {
        if (this.disposed || this.inflight || !this.pending.length)
            return;
        if (this.timer)
            clearTimeout(this.timer);
        this.timer = null;
        const sending = this.pending;
        this.inflight = sending;
        this.pending = [];
        const confirmar = this.confirmPending;
        this.confirmPending = false;
        this.status = "salvando";
        this.error = null;
        this.emit();
        try {
            const result = await this.transport.patch({ revisao: this.server.revisao, clientId: this.clientId, ops: sending.map((queued) => queued.op), confirmar });
            if (result.revisao >= this.server.revisao)
                this.server = { doc: result.documento, revisao: result.revisao };
            this.inflight = null;
            this.status = this.pending.length ? "pendente" : "salvo";
            this.emit();
            this.callbacks.onSaved?.(confirmar);
            if (this.pending.length)
                this.schedule(this.confirmPending ? 0 : LANDING_SAVE_DELAY_MS);
        }
        catch (error) {
            const status = statusOf(error);
            if (status !== null && status >= 400 && status < 500) {
                // Recusa: o lote sai da fila, a pessoa vê o motivo e o rascunho é relido.
                this.inflight = null;
                this.status = this.pending.length ? "pendente" : "salvo";
                this.callbacks.onRejected(messageOf(error, "Não foi possível salvar a alteração."));
                this.emit();
                await this.refetch();
                if (this.pending.length)
                    this.schedule(0);
            }
            else {
                this.pending = [...sending, ...this.pending];
                this.inflight = null;
                this.confirmPending = this.confirmPending || confirmar;
                this.status = "erro";
                this.error = messageOf(error, "Erro ao salvar — tentar novamente");
                this.emit();
            }
        }
    }
    /** Relê o rascunho do servidor (a fila local continua por cima). */
    async refetch() {
        try {
            const draft = await this.transport.draft();
            if (draft.revisao >= this.server.revisao)
                this.server = { doc: draft.documento, revisao: draft.revisao };
            this.emit();
        }
        catch {
            // Sem rede: o próximo evento ou salvamento tenta de novo.
        }
    }
    /** Evento de outra sessão: relê (agrupado) se a revisão é nova. */
    remotePatched(payload) {
        if (payload.clientId === this.clientId)
            return;
        this.callbacks.onRemoteChange?.(payload.blocos ?? [], payload.porNome ?? null, payload.revisao);
        if (payload.revisao <= this.server.revisao)
            return;
        if (this.refetchTimer)
            clearTimeout(this.refetchTimer);
        this.refetchTimer = setTimeout(() => void this.refetch(), 150);
    }
    /** Rascunho trocado inteiro (descartar/restaurar/publicação): a fila local é descartada. */
    reset(draft) {
        if (this.timer)
            clearTimeout(this.timer);
        this.timer = null;
        this.pending = [];
        this.inflight = null;
        this.confirmPending = false;
        this.server = { doc: draft.documento, revisao: draft.revisao };
        this.status = "salvo";
        this.error = null;
        this.emit();
    }
    get hasUnsaved() {
        return this.pending.length > 0 || this.inflight !== null;
    }
    /** Liga (de novo) a sincronização: o StrictMode desmonta e remonta o editor com a mesma instância. */
    activate() {
        this.disposed = false;
        if (this.pending.length && !this.timer)
            this.schedule(this.confirmPending ? 0 : LANDING_SAVE_DELAY_MS);
    }
    dispose() {
        this.disposed = true;
        if (this.timer)
            clearTimeout(this.timer);
        if (this.refetchTimer)
            clearTimeout(this.refetchTimer);
        this.timer = null;
        this.refetchTimer = null;
    }
}
