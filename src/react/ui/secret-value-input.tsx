"use client";

import {
  useEffect,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Copy, Eraser, Eye, EyeOff, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { IconAction } from "./icon-action";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./tooltip";
import { Input } from "./input";
import { Textarea } from "./textarea";
import { cn } from "../lib/utils";

/** Ação sobre um valor secreto: gravar um valor novo ou limpar (ausente = manter o salvo). */
export type SecretValueAction =
  { action: "set"; value: string } | { action: "clear" };

interface SecretValueInputProps {
  id: string;
  /** Nome do campo, usado no placeholder ("Novo valor para senha"). */
  label: string;
  /** Já existe um valor salvo (que só volta ao navegador pelo "Visualizar"). */
  configured: boolean;
  /** Situação exibida sem edição (ex.: "Configurado", "Não configurado"). */
  statusLabel: string;
  action: SecretValueAction | undefined;
  onChange: (action: SecretValueAction | undefined) => void;
  disabled?: boolean;
  /** Motivo que bloqueia definir/substituir (ex.: chave de criptografia ausente). */
  editBlockedReason?: string | null;
  /** Oferece "Limpar" quando há valor salvo (padrão: sim). */
  allowClear?: boolean;
  /** Começa já no campo de digitação (ex.: linha nova). */
  initiallyEditing?: boolean;
  /** Valor de várias linhas (ex.: chave privada): textarea com os caracteres mascarados. */
  multiline?: boolean;
  /**
   * Busca o valor salvo em texto claro (botão "Visualizar", só para quem pode editar). Sem ele, o botão não
   * aparece. O valor vive só no estado do campo: sai ao ocultar, ao entrar em edição e ao sair da tela.
   */
  onReveal?: () => Promise<string>;
}

const swap = {
  initial: { opacity: 0, y: -4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 4 },
  transition: { duration: 0.18 },
};

/** O clique terminou uma seleção de texto (ex.: copiar o valor revelado): não abre a edição. */
function selectingText(): boolean {
  const selection =
    typeof window === "undefined" ? null : window.getSelection();
  return Boolean(
    selection && !selection.isCollapsed && selection.toString().length > 0,
  );
}

/**
 * Campo secreto: o valor salvo fica mascarado. Clicar em qualquer ponto do campo (ou Enter/Espaço com ele em foco)
 * abre a edição (valor novo, sem mostrar o antigo) — não há botão de editar à parte. Com a edição bloqueada, o próprio
 * campo explica o motivo (dica e `aria-disabled`); "Limpar" remove e "Desfazer" volta a manter o atual. Com `onReveal`, o olho mostra e oculta o
 * valor salvo. Usado nos campos privados das integrações e nos headers/variáveis dos MCPs do Agente Opex.
 */
export function SecretValueInput({
  id,
  label,
  configured,
  statusLabel,
  action,
  onChange,
  disabled,
  editBlockedReason,
  allowClear = true,
  initiallyEditing = false,
  multiline = false,
  onReveal,
}: SecretValueInputProps) {
  const [editing, setEditing] = useState(initiallyEditing);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [revealError, setRevealError] = useState<string | null>(null);
  const mode =
    action?.action === "clear"
      ? "clear"
      : editing || action?.action === "set"
        ? "set"
        : "keep";
  const canEdit = !disabled && !editBlockedReason;
  const canReveal = Boolean(onReveal) && configured && mode === "keep";

  // Aba do navegador escondida: o valor revelado volta a ficar mascarado.
  useEffect(() => {
    if (revealed === null) return;
    const hide = () =>
      document.visibilityState === "hidden" && setRevealed(null);
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [revealed]);

  const reset = () => {
    setEditing(false);
    onChange(undefined);
  };

  const startEditing = () => {
    if (!canEdit) return;
    setRevealed(null);
    setRevealError(null);
    setEditing(true);
  };

  const toggleReveal = async () => {
    if (revealed !== null) return setRevealed(null);
    if (!onReveal) return;
    setRevealing(true);
    setRevealError(null);
    try {
      setRevealed(await onReveal());
    } catch (error) {
      const message = (
        error as { response?: { data?: { error?: unknown } } } | null
      )?.response?.data?.error;
      setRevealError(
        typeof message === "string" && message
          ? message
          : "Não foi possível exibir o valor salvo. Tente novamente.",
      );
    } finally {
      setRevealing(false);
    }
  };

  const copy = async () => {
    if (revealed === null) return;
    try {
      await navigator.clipboard.writeText(revealed);
      toast.success(`${label} copiado`);
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const onBoxClick = (event: MouseEvent<HTMLDivElement>) => {
    if (mode !== "keep" || event.defaultPrevented || selectingText()) return;
    startEditing();
  };

  const onBoxKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (mode !== "keep" || event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      startEditing();
    }
  };

  const editable = mode === "keep" && canEdit;
  /** Motivo da edição bloqueada, mostrado na dica do campo (antes ficava no botão de editar). */
  const blockedReason =
    mode === "keep" && !canEdit ? (editBlockedReason ?? "Indisponível") : null;

  return (
    <div className="space-y-1">
      <AnimatePresence mode="wait" initial={false}>
        {mode === "set" ? (
          <motion.div key="set" {...swap} className="flex gap-2">
            {multiline ? (
              <Textarea
                id={id}
                vim={false}
                autoComplete="off"
                spellCheck={false}
                autoFocus={!initiallyEditing}
                rows={5}
                className="font-mono text-xs [-webkit-text-security:disc]"
                placeholder={`Cole ${label.toLowerCase()}`}
                value={action?.action === "set" ? action.value : ""}
                onFocus={(event) =>
                  event.currentTarget.setSelectionRange(
                    event.currentTarget.value.length,
                    event.currentTarget.value.length,
                  )
                }
                onChange={(event) =>
                  onChange(
                    event.target.value
                      ? { action: "set", value: event.target.value }
                      : undefined,
                  )
                }
                disabled={disabled}
              />
            ) : (
              <Input
                id={id}
                type="password"
                autoComplete="new-password"
                autoFocus={!initiallyEditing}
                placeholder={`Novo valor para ${label.toLowerCase()}`}
                value={action?.action === "set" ? action.value : ""}
                onFocus={(event) =>
                  event.currentTarget.setSelectionRange(
                    event.currentTarget.value.length,
                    event.currentTarget.value.length,
                  )
                }
                onChange={(event) =>
                  onChange(
                    event.target.value
                      ? { action: "set", value: event.target.value }
                      : undefined,
                  )
                }
                disabled={disabled}
              />
            )}
            {!initiallyEditing && (
              <IconAction
                label="Desfazer"
                icon={Undo2}
                onClick={reset}
                className="h-10 w-10"
              />
            )}
          </motion.div>
        ) : (
          // A dica do campo explica a edição bloqueada (o motivo também fica no `aria-describedby`).
          <TooltipProvider key={mode} delayDuration={200}>
            <Tooltip open={blockedReason ? undefined : false}>
              <TooltipTrigger asChild>
                <motion.div
                  {...swap}
                  id={mode === "keep" ? id : undefined}
                  role={mode === "keep" ? "button" : undefined}
                  tabIndex={mode === "keep" ? 0 : undefined}
                  aria-label={
                    mode === "keep"
                      ? `${configured ? "Substituir" : "Definir"} ${label.toLowerCase()}`
                      : undefined
                  }
                  aria-disabled={blockedReason ? true : undefined}
                  aria-describedby={blockedReason ? `${id}-blocked` : undefined}
                  onClick={editable ? onBoxClick : undefined}
                  onKeyDown={editable ? onBoxKeyDown : undefined}
                  className={cn(
                    "flex min-h-10 items-center justify-between gap-2 rounded-md border px-3",
                    mode === "clear"
                      ? "border-destructive/40 bg-destructive/5"
                      : "bg-muted/40",
                    editable &&
                      "cursor-pointer transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    blockedReason &&
                      "cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2 py-2 text-sm">
                    {mode === "clear" ? (
                      <span className="text-destructive">
                        Será removido ao salvar
                      </span>
                    ) : (
                      <>
                        <span
                          className={cn(
                            "shrink-0",
                            configured
                              ? "text-foreground"
                              : "text-muted-foreground",
                          )}
                        >
                          {statusLabel}
                        </span>
                        {configured &&
                          (revealed !== null ? (
                            <span
                              className="min-w-0 cursor-auto select-text break-all font-mono text-xs"
                              data-revealed-secret
                              onClick={(event) => event.stopPropagation()}
                            >
                              {revealed}
                            </span>
                          ) : (
                            <span className="tracking-widest text-muted-foreground">
                              ••••••••
                            </span>
                          ))}
                      </>
                    )}
                  </span>
                  <span className="-mr-2 flex shrink-0 items-center">
                    {mode === "clear" ? (
                      <IconAction
                        label="Desfazer"
                        icon={Undo2}
                        onClick={reset}
                      />
                    ) : (
                      <>
                        {canReveal && (
                          <IconAction
                            label={revealed !== null ? "Ocultar" : "Visualizar"}
                            icon={revealed !== null ? EyeOff : Eye}
                            busy={revealing}
                            onClick={() => void toggleReveal()}
                          />
                        )}
                        {revealed !== null && (
                          <IconAction
                            label="Copiar"
                            icon={Copy}
                            onClick={() => void copy()}
                          />
                        )}
                        {configured && allowClear && (
                          <IconAction
                            label="Limpar"
                            icon={Eraser}
                            tone="danger"
                            disabledReason={disabled ? "Indisponível" : null}
                            onClick={() => onChange({ action: "clear" })}
                          />
                        )}
                      </>
                    )}
                  </span>
                  {blockedReason && (
                    <span id={`${id}-blocked`} className="sr-only">
                      {blockedReason}
                    </span>
                  )}
                </motion.div>
              </TooltipTrigger>
              {blockedReason && (
                <TooltipContent className="max-w-64 text-xs">
                  {blockedReason}
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {revealError && mode === "keep" && (
          <motion.p
            key="reveal-error"
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-1 text-xs text-destructive"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />{" "}
            {revealError}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
