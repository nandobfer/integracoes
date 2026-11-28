"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Building2, ExternalLink, Users } from "lucide-react";
import { cardMotion } from "../../react/central/detail/draft.js";
import { EmptyState } from "../../react/feedback/EmptyState.js";
import { ErrorState } from "../../react/feedback/ErrorState.js";
import { useTargetProps } from "../../react/provider.js";
import { apiErrorMessage } from "../../react/runtime.js";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog.js";
import { Badge } from "../../react/ui/badge.js";
import { Button } from "../../react/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card.js";
import { Label } from "../../react/ui/label.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../react/ui/select.js";
import { Skeleton } from "../../react/ui/skeleton.js";
import { usePerfixGroupRoles, usePerfixVersion, useSaveSignupSettings, useSignupSettings } from "./hooks.js";
import { describeUpdate, PERFIX_UPDATE_HINT, shortRef } from "./index.js";
export const DEFAULT_PERFIX_TEXTS = {
    groupsTitle: "Perfis por grupo",
    groupsDescription: "Dentro de um grupo, os perfis dele substituem os globais de quem tem vínculo com perfil.",
    groupLabel: "Grupo",
    noGroupsTitle: "Nenhum grupo",
    noGroupsDescription: "Os perfis de cada grupo aparecem aqui quando houver grupos cadastrados.",
    noGroupRolesTitle: "Nenhum perfil no grupo",
    noGroupRolesDescription: "O grupo ainda não tem perfis próprios.",
    groupRolesError: "Não foi possível carregar os perfis do grupo",
    signupDescription: "Perfil dado a quem cria a própria conta.",
    signupHelper: "Aplica-se ao cadastro pela tela de entrada (Criar conta) e ao primeiro login com provedor externo.",
};
const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } };
function CardShell({ title, description, actions, children }) {
    return (_jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-start justify-between gap-4 space-y-0", children: [_jsxs("div", { className: "space-y-1.5", children: [_jsx(CardTitle, { children: title }), description && _jsx(CardDescription, { children: description })] }), actions] }), _jsx(CardContent, { children: children })] }));
}
/** "Versão em uso": commit fixado, versão do pacote e a verificação de versão nova (GitHub, cache de 1 h). */
export function PerfixVersionCard() {
    const query = usePerfixVersion();
    const target = useTargetProps("perfix.versao");
    return (_jsx(motion.div, { ...cardMotion, ...target, children: _jsx(CardShell, { title: "Vers\u00E3o em uso", description: "Biblioteca de permiss\u00F5es instalada (perfis, hierarquia e escopos).", children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { ...fade, children: _jsx(Skeleton, { className: "h-12 w-full" }) }, "loading")) : query.isError || !query.data ? (_jsx(motion.div, { ...fade, children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar a vers\u00E3o", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : (_jsxs(motion.dl, { ...fade, className: "grid gap-4 text-sm sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("dt", { className: "text-muted-foreground", children: "Commit fixado" }), _jsx("dd", { className: "font-mono", children: query.data.pinnedRef ? shortRef(query.data.pinnedRef) : "Não identificado" })] }), _jsxs("div", { children: [_jsx("dt", { className: "text-muted-foreground", children: "Vers\u00E3o do pacote" }), _jsx("dd", { children: query.data.packageVersion ?? "Não identificada" })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("dt", { className: "text-muted-foreground", children: "Vers\u00E3o nova" }), _jsxs("dd", { className: "flex flex-wrap items-center gap-3", children: [_jsx(Badge, { variant: describeUpdate(query.data.update).tone === "success" ? "success" : describeUpdate(query.data.update).tone === "warning" ? "warning" : "secondary", children: describeUpdate(query.data.update).text }), _jsxs("a", { href: `https://github.com/${query.data.repository}`, target: "_blank", rel: "noreferrer", className: "inline-flex items-center gap-1 text-primary hover:underline", children: ["Reposit\u00F3rio ", _jsx(ExternalLink, { className: "size-3.5", "aria-hidden": true })] })] })] }), _jsx("p", { className: "text-muted-foreground sm:col-span-2", children: PERFIX_UPDATE_HINT })] }, "data")) }) }) }));
}
/** Escopos de dados definidos pelo app, com a dependência entre eles. */
export function PerfixScopesCard({ scopes }) {
    const target = useTargetProps("perfix.escopos");
    const labelOf = (name) => scopes.find((scope) => scope.name === name)?.label ?? name;
    return (_jsx(motion.div, { ...cardMotion, ...target, children: _jsx(CardShell, { title: "Escopos", description: "Restri\u00E7\u00F5es de dados que um perfil pode ligar. Restringido sem valores, o escopo fica vazio, nunca global.", children: _jsx("ul", { className: "divide-y", children: scopes.map((scope) => (_jsxs("li", { className: "flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-medium", children: scope.label }), _jsx("p", { className: "text-sm text-muted-foreground", children: scope.description })] }), scope.requires && _jsx(Badge, { variant: "outline", children: `Exige ${labelOf(scope.requires)}` })] }, scope.name))) }) }) }));
}
/** Perfis na ordem da hierarquia (topo primeiro), só leitura: posição, nome, acesso e escopos restringidos. */
export function PerfixRoleList({ roles, scopes }) {
    const labelOf = (name) => scopes.find((scope) => scope.name === name)?.label ?? name;
    return (_jsx(motion.ol, { initial: "hidden", animate: "visible", variants: { visible: { transition: { staggerChildren: 0.03 } } }, className: "divide-y", children: roles.map((role) => (_jsxs(motion.li, { variants: { hidden: { opacity: 0, y: 4 }, visible: { opacity: 1, y: 0 } }, transition: { duration: 0.2, ease: "easeOut" }, className: "flex flex-col gap-2 py-3 sm:flex-row sm:items-center", children: [_jsxs("span", { className: "w-8 shrink-0 text-sm tabular-nums text-muted-foreground", children: [role.posicao, "\u00BA"] }), _jsx("span", { className: "min-w-0 flex-1 font-medium", children: role.nome }), _jsxs("span", { className: "flex flex-wrap items-center gap-2", children: [!role.ativo && _jsx(Badge, { variant: "secondary", children: "Inativo" }), role.acessoTotal ? _jsx(Badge, { children: "Acesso total" }) : _jsx(Badge, { variant: "secondary", children: `${role.permissoes} permissões` }), role.escopos.map((scope) => (_jsx(Badge, { variant: "outline", children: labelOf(scope) }, scope)))] })] }, role.id))) }));
}
/** Perfis do grupo escolhido no seletor (só leitura), com o atalho do app para gerenciar. */
function GroupRoles({ overview, texts }) {
    const [groupId, setGroupId] = useState(overview.empresas[0]?.id ?? null);
    const query = usePerfixGroupRoles(groupId);
    const group = overview.empresas.find((item) => item.id === groupId);
    const link = group && texts.groupRolesLink?.(group);
    if (overview.empresas.length === 0)
        return _jsx(EmptyState, { icon: Building2, title: texts.noGroupsTitle, description: texts.noGroupsDescription });
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "perfix-empresa", children: texts.groupLabel }), _jsxs(Select, { value: groupId ?? undefined, onValueChange: setGroupId, children: [_jsx(SelectTrigger, { id: "perfix-empresa", className: "w-full", children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: overview.empresas.map((item) => (_jsx(SelectItem, { value: item.id, children: item.nome }, item.id))) })] })] }), _jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { ...fade, children: _jsx(Skeleton, { className: "h-24 w-full" }) }, "loading")) : query.isError || !query.data ? (_jsx(motion.div, { ...fade, children: _jsx(ErrorState, { title: texts.groupRolesError, description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : query.data.length === 0 ? (_jsx(motion.div, { ...fade, children: _jsx(EmptyState, { icon: Users, title: texts.noGroupRolesTitle, description: texts.noGroupRolesDescription }) }, "empty")) : (_jsx(motion.div, { ...fade, children: _jsx(PerfixRoleList, { roles: query.data, scopes: overview.escopos }) }, `roles-${groupId}`)) }), link && (_jsx(Link, { href: link.href, className: "self-start font-medium text-primary hover:underline", children: link.label }))] }));
}
/** Aba "Perfis": os globais na ordem da hierarquia e os de cada grupo, só leitura, com atalhos para editar. */
export function PerfixRolesOverview({ overview, texts = DEFAULT_PERFIX_TEXTS }) {
    const globalTarget = useTargetProps("perfix.perfis.globais");
    const groupTarget = useTargetProps("perfix.perfis.empresa");
    return (_jsxs(_Fragment, { children: [_jsx(motion.div, { ...cardMotion, ...globalTarget, children: _jsx(CardShell, { title: "Perfis globais", description: "Na ordem da hierarquia: um perfil s\u00F3 gerencia os que est\u00E3o abaixo dele.", actions: texts.globalRolesHref ? (_jsx(Link, { href: texts.globalRolesHref, className: "shrink-0 text-sm font-medium text-primary hover:underline", children: "Gerenciar perfis" })) : undefined, children: overview.perfisGlobais.length ? (_jsx(PerfixRoleList, { roles: overview.perfisGlobais, scopes: overview.escopos })) : (_jsx(EmptyState, { icon: Users, title: "Nenhum perfil global", description: "Rode o bootstrap do administrador para criar os perfis iniciais." })) }) }), _jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.05 }, ...groupTarget, children: _jsx(CardShell, { title: texts.groupsTitle, description: texts.groupsDescription, children: _jsx(GroupRoles, { overview: overview, texts: texts }) }) })] }));
}
/** Valor do seletor para "sem perfil padrão" (o Radix não aceita `value=""`). */
export const NO_DEFAULT_ROLE = "__sem_perfil__";
function Notice({ title, children }) {
    return (_jsxs("div", { role: "alert", className: "flex gap-3 rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3 text-sm", children: [_jsx(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0 text-yellow-600", "aria-hidden": true }), _jsxs("div", { children: [_jsx("p", { className: "font-medium", children: title }), _jsx("p", { className: "text-muted-foreground", children: children })] })] }));
}
function SignupForm({ settings, readOnly, texts }) {
    const save = useSaveSignupSettings();
    // Perfil salvo que deixou de valer não está nas opções: cadastro fechado.
    const current = settings.roleOptions.some((item) => item.id === settings.defaultRoleId) ? settings.defaultRoleId : NO_DEFAULT_ROLE;
    const [selected, setSelected] = useState(current);
    const [confirmClose, setConfirmClose] = useState(false);
    const dirty = selected !== current;
    const persist = () => save.mutateAsync({ defaultRoleId: selected === NO_DEFAULT_ROLE ? null : selected, version: settings.version });
    const notice = settings.closedReason && selected !== NO_DEFAULT_ROLE ? settings.closedReason : selected === NO_DEFAULT_ROLE ? "Sem perfil padrão válido, novos cadastros (Criar conta e primeiro login com provedor externo) ficam bloqueados." : null;
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "auth-default-role", children: "Perfil padr\u00E3o de novos usu\u00E1rios" }), _jsxs(Select, { value: selected, onValueChange: setSelected, disabled: readOnly || save.isPending, children: [_jsx(SelectTrigger, { id: "auth-default-role", className: "w-full", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: NO_DEFAULT_ROLE, children: "Sem perfil \u2014 cadastro indispon\u00EDvel" }), settings.roleOptions.map((item) => (_jsx(SelectItem, { value: item.id, children: item.nome }, item.id)))] })] }), _jsx("p", { className: "text-xs text-muted-foreground", children: texts.signupHelper })] }), _jsx(AnimatePresence, { initial: false, mode: "wait", children: notice && (_jsx(motion.div, { initial: { opacity: 0, y: -4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 }, transition: { duration: 0.18 }, children: _jsx(Notice, { title: "Cadastro fechado", children: notice }) }, notice)) }), !readOnly && (_jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setSelected(current), disabled: !dirty || save.isPending, children: "Desfazer" }), _jsx(Button, { type: "button", disabled: !dirty || save.isPending, onClick: () => (selected === NO_DEFAULT_ROLE ? setConfirmClose(true) : void persist().catch(() => undefined)), children: save.isPending ? "Salvando…" : "Salvar" })] })), _jsx(AlertDialog, { open: confirmClose, onOpenChange: setConfirmClose, children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Fechar novos cadastros?" }), _jsx(AlertDialogDescription, { children: "Sem perfil padr\u00E3o, ningu\u00E9m consegue criar conta pela tela de entrada nem entrar pela primeira vez com um provedor externo. Quem j\u00E1 tem conta continua entrando." })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancelar" }), _jsx(AlertDialogAction, { className: "bg-destructive text-destructive-foreground hover:bg-destructive/90", onClick: () => void persist().catch(() => undefined), children: "Fechar cadastros" })] })] }) })] }));
}
/** "Cadastro de novos usuários": o perfil padrão de quem se cadastra sozinho (sem perfil = cadastro fechado). */
export function SignupSettingsCard({ readOnly = false, texts = DEFAULT_PERFIX_TEXTS }) {
    const query = useSignupSettings();
    const target = useTargetProps("perfix.cadastro");
    return (_jsx(motion.div, { ...cardMotion, transition: { ...cardMotion.transition, delay: 0.05 }, ...target, children: _jsx(CardShell, { title: "Cadastro de novos usu\u00E1rios", description: texts.signupDescription, children: _jsx(AnimatePresence, { mode: "wait", initial: false, children: query.isLoading ? (_jsx(motion.div, { ...fade, children: _jsx(Skeleton, { className: "h-12 w-full" }) }, "loading")) : query.isError || !query.data ? (_jsx(motion.div, { ...fade, children: _jsx(ErrorState, { title: "N\u00E3o foi poss\u00EDvel carregar o cadastro de novos usu\u00E1rios", description: apiErrorMessage(query.error, "Tente novamente."), onRetry: () => void query.refetch() }) }, "error")) : (_jsx(motion.div, { ...fade, children: _jsx(SignupForm, { settings: query.data, readOnly: readOnly, texts: texts }) }, `form-${query.data.version}`)) }) }) }));
}
