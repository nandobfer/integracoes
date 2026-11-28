"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { AlertTriangle, Building2, ExternalLink, Users } from "lucide-react"
import { cardMotion } from "../../react/central/detail/draft"
import { EmptyState } from "../../react/feedback/EmptyState"
import { ErrorState } from "../../react/feedback/ErrorState"
import { useTargetProps } from "../../react/provider"
import { apiErrorMessage } from "../../react/runtime"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../react/ui/alert-dialog"
import { Badge } from "../../react/ui/badge"
import { Button } from "../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { Label } from "../../react/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../react/ui/select"
import { Skeleton } from "../../react/ui/skeleton"
import { usePerfixGroupRoles, usePerfixVersion, useSaveSignupSettings, useSignupSettings } from "./hooks"
import { describeUpdate, PERFIX_UPDATE_HINT, shortRef, type PerfixGroupOptionDto, type PerfixOverviewDto, type PerfixRoleDto, type PerfixScopeDto, type PerfixSignupSettingsDto } from "./index"

/** Textos e atalhos do app nos cards do Perfix (os grupos com perfis próprios, no app, são as empresas). */
export interface PerfixTexts {
    /** Onde gerenciar os perfis globais (atalho do card "Perfis globais"); sem ele, sem atalho. */
    globalRolesHref?: string
    groupsTitle: string
    groupsDescription: string
    groupLabel: string
    noGroupsTitle: string
    noGroupsDescription: string
    noGroupRolesTitle: string
    noGroupRolesDescription: string
    groupRolesError: string
    /** Atalho para gerenciar os perfis do grupo; sem ele, sem atalho. */
    groupRolesLink?: (group: PerfixGroupOptionDto) => { href: string; label: string }
    signupDescription: string
    signupHelper: string
}

export const DEFAULT_PERFIX_TEXTS: PerfixTexts = {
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
}

const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } }

function CardShell({ title, description, actions, children }: { title: string; description?: string; actions?: ReactNode; children: ReactNode }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                <div className="space-y-1.5">
                    <CardTitle>{title}</CardTitle>
                    {description && <CardDescription>{description}</CardDescription>}
                </div>
                {actions}
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    )
}

/** "Versão em uso": commit fixado, versão do pacote e a verificação de versão nova (GitHub, cache de 1 h). */
export function PerfixVersionCard() {
    const query = usePerfixVersion()
    const target = useTargetProps("perfix.versao")
    return (
        <motion.div {...cardMotion} {...target}>
            <CardShell title="Versão em uso" description="Biblioteca de permissões instalada (perfis, hierarquia e escopos).">
                <AnimatePresence mode="wait" initial={false}>
                    {query.isLoading ? (
                        <motion.div key="loading" {...fade}>
                            <Skeleton className="h-12 w-full" />
                        </motion.div>
                    ) : query.isError || !query.data ? (
                        <motion.div key="error" {...fade}>
                            <ErrorState title="Não foi possível carregar a versão" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                        </motion.div>
                    ) : (
                        <motion.dl key="data" {...fade} className="grid gap-4 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="text-muted-foreground">Commit fixado</dt>
                                <dd className="font-mono">{query.data.pinnedRef ? shortRef(query.data.pinnedRef) : "Não identificado"}</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Versão do pacote</dt>
                                <dd>{query.data.packageVersion ?? "Não identificada"}</dd>
                            </div>
                            <div className="sm:col-span-2">
                                <dt className="text-muted-foreground">Versão nova</dt>
                                <dd className="flex flex-wrap items-center gap-3">
                                    <Badge variant={describeUpdate(query.data.update).tone === "success" ? "success" : describeUpdate(query.data.update).tone === "warning" ? "warning" : "secondary"}>{describeUpdate(query.data.update).text}</Badge>
                                    <a href={`https://github.com/${query.data.repository}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                                        Repositório <ExternalLink className="size-3.5" aria-hidden />
                                    </a>
                                </dd>
                            </div>
                            <p className="text-muted-foreground sm:col-span-2">{PERFIX_UPDATE_HINT}</p>
                        </motion.dl>
                    )}
                </AnimatePresence>
            </CardShell>
        </motion.div>
    )
}

/** Escopos de dados definidos pelo app, com a dependência entre eles. */
export function PerfixScopesCard({ scopes }: { scopes: readonly PerfixScopeDto[] }) {
    const target = useTargetProps("perfix.escopos")
    const labelOf = (name: string) => scopes.find((scope) => scope.name === name)?.label ?? name
    return (
        <motion.div {...cardMotion} {...target}>
            <CardShell title="Escopos" description="Restrições de dados que um perfil pode ligar. Restringido sem valores, o escopo fica vazio, nunca global.">
                <ul className="divide-y">
                    {scopes.map((scope) => (
                        <li key={scope.name} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <p className="font-medium">{scope.label}</p>
                                <p className="text-sm text-muted-foreground">{scope.description}</p>
                            </div>
                            {scope.requires && <Badge variant="outline">{`Exige ${labelOf(scope.requires)}`}</Badge>}
                        </li>
                    ))}
                </ul>
            </CardShell>
        </motion.div>
    )
}

/** Perfis na ordem da hierarquia (topo primeiro), só leitura: posição, nome, acesso e escopos restringidos. */
export function PerfixRoleList({ roles, scopes }: { roles: readonly PerfixRoleDto[]; scopes: readonly PerfixScopeDto[] }) {
    const labelOf = (name: string) => scopes.find((scope) => scope.name === name)?.label ?? name
    return (
        <motion.ol initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.03 } } }} className="divide-y">
            {roles.map((role) => (
                <motion.li key={role.id} variants={{ hidden: { opacity: 0, y: 4 }, visible: { opacity: 1, y: 0 } }} transition={{ duration: 0.2, ease: "easeOut" }} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                    <span className="w-8 shrink-0 text-sm tabular-nums text-muted-foreground">{role.posicao}º</span>
                    <span className="min-w-0 flex-1 font-medium">{role.nome}</span>
                    <span className="flex flex-wrap items-center gap-2">
                        {!role.ativo && <Badge variant="secondary">Inativo</Badge>}
                        {role.acessoTotal ? <Badge>Acesso total</Badge> : <Badge variant="secondary">{`${role.permissoes} permissões`}</Badge>}
                        {role.escopos.map((scope) => (
                            <Badge key={scope} variant="outline">
                                {labelOf(scope)}
                            </Badge>
                        ))}
                    </span>
                </motion.li>
            ))}
        </motion.ol>
    )
}

/** Perfis do grupo escolhido no seletor (só leitura), com o atalho do app para gerenciar. */
function GroupRoles({ overview, texts }: { overview: PerfixOverviewDto; texts: PerfixTexts }) {
    const [groupId, setGroupId] = useState<string | null>(overview.empresas[0]?.id ?? null)
    const query = usePerfixGroupRoles(groupId)
    const group = overview.empresas.find((item) => item.id === groupId)
    const link = group && texts.groupRolesLink?.(group)

    if (overview.empresas.length === 0) return <EmptyState icon={Building2} title={texts.noGroupsTitle} description={texts.noGroupsDescription} />

    return (
        <div className="flex flex-col gap-4">
            <div className="space-y-2">
                <Label htmlFor="perfix-empresa">{texts.groupLabel}</Label>
                <Select value={groupId ?? undefined} onValueChange={setGroupId}>
                    <SelectTrigger id="perfix-empresa" className="w-full">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {overview.empresas.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                                {item.nome}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <AnimatePresence mode="wait" initial={false}>
                {query.isLoading ? (
                    <motion.div key="loading" {...fade}>
                        <Skeleton className="h-24 w-full" />
                    </motion.div>
                ) : query.isError || !query.data ? (
                    <motion.div key="error" {...fade}>
                        <ErrorState title={texts.groupRolesError} description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                    </motion.div>
                ) : query.data.length === 0 ? (
                    <motion.div key="empty" {...fade}>
                        <EmptyState icon={Users} title={texts.noGroupRolesTitle} description={texts.noGroupRolesDescription} />
                    </motion.div>
                ) : (
                    <motion.div key={`roles-${groupId}`} {...fade}>
                        <PerfixRoleList roles={query.data} scopes={overview.escopos} />
                    </motion.div>
                )}
            </AnimatePresence>
            {link && (
                <Link href={link.href} className="self-start font-medium text-primary hover:underline">
                    {link.label}
                </Link>
            )}
        </div>
    )
}

/** Aba "Perfis": os globais na ordem da hierarquia e os de cada grupo, só leitura, com atalhos para editar. */
export function PerfixRolesOverview({ overview, texts = DEFAULT_PERFIX_TEXTS }: { overview: PerfixOverviewDto; texts?: PerfixTexts }) {
    const globalTarget = useTargetProps("perfix.perfis.globais")
    const groupTarget = useTargetProps("perfix.perfis.empresa")
    return (
        <>
            <motion.div {...cardMotion} {...globalTarget}>
                <CardShell
                    title="Perfis globais"
                    description="Na ordem da hierarquia: um perfil só gerencia os que estão abaixo dele."
                    actions={
                        texts.globalRolesHref ? (
                            <Link href={texts.globalRolesHref} className="shrink-0 text-sm font-medium text-primary hover:underline">
                                Gerenciar perfis
                            </Link>
                        ) : undefined
                    }
                >
                    {overview.perfisGlobais.length ? (
                        <PerfixRoleList roles={overview.perfisGlobais} scopes={overview.escopos} />
                    ) : (
                        <EmptyState icon={Users} title="Nenhum perfil global" description="Rode o bootstrap do administrador para criar os perfis iniciais." />
                    )}
                </CardShell>
            </motion.div>
            <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.05 }} {...groupTarget}>
                <CardShell title={texts.groupsTitle} description={texts.groupsDescription}>
                    <GroupRoles overview={overview} texts={texts} />
                </CardShell>
            </motion.div>
        </>
    )
}

/** Valor do seletor para "sem perfil padrão" (o Radix não aceita `value=""`). */
export const NO_DEFAULT_ROLE = "__sem_perfil__"

function Notice({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div role="alert" className="flex gap-3 rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3 text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-600" aria-hidden />
            <div>
                <p className="font-medium">{title}</p>
                <p className="text-muted-foreground">{children}</p>
            </div>
        </div>
    )
}

function SignupForm({ settings, readOnly, texts }: { settings: PerfixSignupSettingsDto; readOnly: boolean; texts: PerfixTexts }) {
    const save = useSaveSignupSettings()
    // Perfil salvo que deixou de valer não está nas opções: cadastro fechado.
    const current = settings.roleOptions.some((item) => item.id === settings.defaultRoleId) ? settings.defaultRoleId! : NO_DEFAULT_ROLE
    const [selected, setSelected] = useState(current)
    const [confirmClose, setConfirmClose] = useState(false)
    const dirty = selected !== current
    const persist = () => save.mutateAsync({ defaultRoleId: selected === NO_DEFAULT_ROLE ? null : selected, version: settings.version })
    const notice = settings.closedReason && selected !== NO_DEFAULT_ROLE ? settings.closedReason : selected === NO_DEFAULT_ROLE ? "Sem perfil padrão válido, novos cadastros (Criar conta e primeiro login com provedor externo) ficam bloqueados." : null

    return (
        <div className="flex flex-col gap-4">
            <div className="space-y-2">
                <Label htmlFor="auth-default-role">Perfil padrão de novos usuários</Label>
                <Select value={selected} onValueChange={setSelected} disabled={readOnly || save.isPending}>
                    <SelectTrigger id="auth-default-role" className="w-full">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NO_DEFAULT_ROLE}>Sem perfil — cadastro indisponível</SelectItem>
                        {settings.roleOptions.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                                {item.nome}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{texts.signupHelper}</p>
            </div>
            <AnimatePresence initial={false} mode="wait">
                {notice && (
                    <motion.div key={notice} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
                        <Notice title="Cadastro fechado">{notice}</Notice>
                    </motion.div>
                )}
            </AnimatePresence>
            {!readOnly && (
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setSelected(current)} disabled={!dirty || save.isPending}>
                        Desfazer
                    </Button>
                    <Button type="button" disabled={!dirty || save.isPending} onClick={() => (selected === NO_DEFAULT_ROLE ? setConfirmClose(true) : void persist().catch(() => undefined))}>
                        {save.isPending ? "Salvando…" : "Salvar"}
                    </Button>
                </div>
            )}
            <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Fechar novos cadastros?</AlertDialogTitle>
                        <AlertDialogDescription>Sem perfil padrão, ninguém consegue criar conta pela tela de entrada nem entrar pela primeira vez com um provedor externo. Quem já tem conta continua entrando.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => void persist().catch(() => undefined)}>
                            Fechar cadastros
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

/** "Cadastro de novos usuários": o perfil padrão de quem se cadastra sozinho (sem perfil = cadastro fechado). */
export function SignupSettingsCard({ readOnly = false, texts = DEFAULT_PERFIX_TEXTS }: { readOnly?: boolean; texts?: PerfixTexts }) {
    const query = useSignupSettings()
    const target = useTargetProps("perfix.cadastro")
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.05 }} {...target}>
            <CardShell title="Cadastro de novos usuários" description={texts.signupDescription}>
                <AnimatePresence mode="wait" initial={false}>
                    {query.isLoading ? (
                        <motion.div key="loading" {...fade}>
                            <Skeleton className="h-12 w-full" />
                        </motion.div>
                    ) : query.isError || !query.data ? (
                        <motion.div key="error" {...fade}>
                            <ErrorState title="Não foi possível carregar o cadastro de novos usuários" description={apiErrorMessage(query.error, "Tente novamente.")} onRetry={() => void query.refetch()} />
                        </motion.div>
                    ) : (
                        <motion.div key={`form-${query.data.version}`} {...fade}>
                            <SignupForm settings={query.data} readOnly={readOnly} texts={texts} />
                        </motion.div>
                    )}
                </AnimatePresence>
            </CardShell>
        </motion.div>
    )
}
