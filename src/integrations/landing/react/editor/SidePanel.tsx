"use client"

import { useEffect, useId, useState, type ReactNode } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { ArchiveRestore, ArrowDown, ArrowUp, Eye, EyeOff, Info, MousePointerClick } from "lucide-react"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import { apiErrorMessage } from "../../../../react/runtime"
import { Badge } from "../../../../react/ui/badge"
import { Button } from "../../../../react/ui/button"
import { Input } from "../../../../react/ui/input"
import { Label } from "../../../../react/ui/label"
import { Textarea } from "../../../../react/ui/textarea"
import { Switch } from "../../../../react/ui/switch"
import { OptionTabs } from "../../../../react/ui/option-tabs"
import { cn } from "../../../../react/lib/utils"
import { factoryBlockSpacing, factorySectionSpacing } from "../../document/factory"
import type { LandingBlock, LandingSection } from "../../document/definition"
import { findBlock, findSection, sectionLabel, sectionMovable } from "../../document/rules"
import { LANDING_COLUMNS, LANDING_FONT_WEIGHTS, LANDING_FONT_WEIGHT_LABELS, LANDING_LAYOUT_MODE_LABELS, LANDING_LINE_HEIGHTS, LANDING_LINE_HEIGHT_LABELS, LANDING_TEXT_ALIGNS, LANDING_TEXT_ALIGN_LABELS, LANDING_TEXT_SIZES, LANDING_TEXT_SIZE_LABELS, type LandingResponsive } from "../../document/tokens"
import { landingEditorApi, landingEditorKeys } from "./api"
import { useLandingEditor, type LandingPanelTab } from "./controller"
import { FieldEditor } from "./FieldEditors"
import { targetLabel } from "./fields"
import { deviceLabel, OptionSelect, PaletteControl, SpacingControl, valueForDevice, withDeviceValue } from "./TokenControls"
import { VersionDialog } from "./VersionDialog"
import { PageDesignerPanel } from "./ai/PageDesignerPanel"
import { BlockMotionPanel, PageMotionPanel, SectionMotionPanel } from "./MotionControls"

/** Painel auxiliar ao lado da prévia: elemento selecionado, estilo de texto, página (SEO e menu), histórico e IA. */

const TABS: { value: LandingPanelTab; label: string }[] = [
    { value: "elemento", label: "Elemento" },
    { value: "estilo", label: "Estilo" },
    { value: "movimento", label: "Movimento" },
    { value: "pagina", label: "Página" },
    { value: "historico", label: "Histórico" },
]

const formatDateTime = (iso: string) => format(new Date(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })

function Empty({ text }: { text: string }) {
    return (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
            <MousePointerClick aria-hidden className="size-6" />
            {text}
        </div>
    )
}

function Note({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "warning" }) {
    return (
        <p className={cn("flex gap-2 rounded-md px-3 py-2 text-xs", tone === "warning" ? "bg-warning/15 text-foreground" : "bg-muted text-muted-foreground")}>
            <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span>{children}</span>
        </p>
    )
}

function BlockPanel({ block }: { block: LandingBlock }) {
    const editor = useLandingEditor()
    const type = editor.model.blocos[block.tipo]
    const location = findBlock(editor.doc, block.id)
    const grid = location?.section.layout.modo === "grade"
    const lockedBy = editor.lockedBy(block.id)
    const disabled = !editor.canEdit || Boolean(lockedBy)
    const setSpacing = (campo: "antes" | "depois", valor: LandingResponsive<string>, label: string) => editor.apply([{ op: "set-block-spacing", bloco: block.id, campo, valor }], { label, confirm: true })
    const fallback = factoryBlockSpacing(editor.model, block.id)
    return (
        <div className="flex flex-col gap-4">
            <div>
                <p className="text-sm font-semibold">{targetLabel(editor.model, editor.doc, block.id)}</p>
                {type?.descricao && <p className="text-xs text-muted-foreground">{type.descricao}</p>}
            </div>
            {lockedBy && <Note tone="warning">{`${lockedBy} está editando este elemento. Os campos voltam a ficar disponíveis quando a edição terminar.`}</Note>}
            {block.origem === "ia" && <Note>Gerado pela IA: alterações automáticas não mexem neste elemento sem você pedir.</Note>}
            {type?.aviso && <Note tone="warning">{type.aviso}</Note>}
            {type?.somenteLeitura ? (
                <Note>{type.somenteLeitura}</Note>
            ) : (
                type?.fields.map((def) => <FieldEditor key={def.path} block={block} def={def} base="" disabled={disabled} />)
            )}
            <div className="flex flex-col gap-3 border-t pt-4">
                <p className="text-sm font-semibold">Espaçamento · {deviceLabel(editor.device)}</p>
                <SpacingControl label="Espaço antes" value={block.espacamento.antes} device={editor.device} steps={editor.model.espacamentos} disabled={disabled} onChange={(next) => setSpacing("antes", next, "Espaço antes")} onDefault={() => setSpacing("antes", fallback.antes, "Espaço antes: padrão")} />
                <SpacingControl label="Espaço depois" value={block.espacamento.depois} device={editor.device} steps={editor.model.espacamentos} disabled={disabled} onChange={(next) => setSpacing("depois", next, "Espaço depois")} onDefault={() => setSpacing("depois", fallback.depois, "Espaço depois: padrão")} />
                {grid && (
                    <OptionSelect
                        label={`Colunas ocupadas · ${deviceLabel(editor.device)}`}
                        value={valueForDevice(block.colunas, editor.device).value}
                        options={LANDING_COLUMNS.map((n) => ({ value: n, label: `${n}` }))}
                        disabled={!editor.canEdit}
                        onChange={(next) => editor.apply([{ op: "set-block-columns", bloco: block.id, valor: withDeviceValue(block.colunas, editor.device, next) }], { label: "Colunas do bloco", confirm: true })}
                    />
                )}
            </div>
        </div>
    )
}

function SectionPanel({ section }: { section: LandingSection }) {
    const editor = useLandingEditor()
    const type = editor.model.secoes[section.tipo]
    const set = (campo: "visivel" | "rotuloMenu" | "layout.modo" | "layout.colunas" | "espacamento.topo" | "espacamento.base" | "espacamento.gap", valor: unknown, label: string) => editor.apply([{ op: "set-section", secao: section.id, campo, valor }], { label, confirm: true })
    const fallback = factorySectionSpacing(editor.model, section.id)
    const switchId = `secao-visivel-${section.id}`
    return (
        <div className="flex flex-col gap-4">
            <div>
                <p className="text-sm font-semibold">Seção {sectionLabel(editor.model, section)}</p>
                {type?.descricao && <p className="text-xs text-muted-foreground">{type.descricao}</p>}
            </div>
            {editor.model.menu && <SectionNameField section={section} />}
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                    <Label htmlFor={switchId}>Aparece na página</Label>
                    <Switch id={switchId} checked={section.visivel} disabled={!editor.canEdit || type?.obrigatoria} aria-describedby={type?.obrigatoria ? `${switchId}-motivo` : undefined} onCheckedChange={(checked) => set("visivel", checked, checked ? "Mostrar seção" : "Esconder seção")} />
                </div>
                {type?.obrigatoria && (
                    <p id={`${switchId}-motivo`} className="text-xs text-muted-foreground">
                        Seção obrigatória: não pode ser escondida.
                    </p>
                )}
            </div>
            <OptionSelect label="Arranjo dos blocos" value={section.layout.modo} options={(["pilha", "grade"] as const).map((value) => ({ value, label: LANDING_LAYOUT_MODE_LABELS[value] }))} disabled={!editor.canEdit} onChange={(next) => set("layout.modo", next ?? "pilha", "Arranjo da seção")} />
            {section.layout.modo === "grade" && (
                <OptionSelect
                    label={`Colunas · ${deviceLabel(editor.device)}`}
                    value={valueForDevice(section.layout.colunas, editor.device).value}
                    options={LANDING_COLUMNS.map((n) => ({ value: n, label: `${n}` }))}
                    disabled={!editor.canEdit}
                    onChange={(next) => set("layout.colunas", withDeviceValue(section.layout.colunas, editor.device, next), "Colunas da seção")}
                />
            )}
            <div className="flex flex-col gap-3 border-t pt-4">
                <p className="text-sm font-semibold">Espaçamento · {deviceLabel(editor.device)}</p>
                <SpacingControl label="Respiro de cima" value={section.espacamento.topo} device={editor.device} steps={editor.model.espacamentos} disabled={!editor.canEdit} onChange={(next) => set("espacamento.topo", next, "Respiro de cima")} onDefault={() => set("espacamento.topo", fallback.topo, "Respiro de cima: padrão")} />
                <SpacingControl label="Respiro de baixo" value={section.espacamento.base} device={editor.device} steps={editor.model.espacamentos} disabled={!editor.canEdit} onChange={(next) => set("espacamento.base", next, "Respiro de baixo")} onDefault={() => set("espacamento.base", fallback.base, "Respiro de baixo: padrão")} />
                <SpacingControl label="Espaço entre os blocos" value={section.espacamento.gap} device={editor.device} steps={editor.model.espacamentos} disabled={!editor.canEdit} onChange={(next) => set("espacamento.gap", next, "Espaço entre os blocos")} onDefault={() => set("espacamento.gap", fallback.gap, "Espaço entre os blocos: padrão")} />
            </div>
        </div>
    )
}

function ElementTab() {
    const editor = useLandingEditor()
    const selection = editor.selection
    if (!selection) return <Empty text="Clique em um elemento da prévia para editá-lo aqui. Clique em um texto para editá-lo no próprio lugar." />
    if (selection.kind === "block") {
        const found = findBlock(editor.doc, selection.id)
        return found ? <BlockPanel block={found.block} /> : <Empty text="O elemento não existe mais." />
    }
    const found = findSection(editor.doc, selection.id)
    return found ? <SectionPanel section={found.section} /> : <Empty text="A seção não existe mais." />
}

function MotionTab() {
    const editor = useLandingEditor()
    const selection = editor.selection
    if (!selection) return <Empty text="Selecione um elemento ou uma seção na prévia para mudar a animação de entrada, o efeito ao passar o mouse e os detalhes animados." />
    if (selection.kind === "block") {
        const found = findBlock(editor.doc, selection.id)
        return found ? <BlockMotionPanel block={found.block} /> : <Empty text="O elemento não existe mais." />
    }
    const found = findSection(editor.doc, selection.id)
    if (!found) return <Empty text="A seção não existe mais." />
    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm font-semibold">Seção {sectionLabel(editor.model, found.section)}</p>
            <SectionMotionPanel section={found.section} />
        </div>
    )
}

/** "Itens do menu": a lista do bloco de menu do kit (editar, adicionar, remover e reordenar). */
function MenuItems() {
    const editor = useLandingEditor()
    const menu = editor.model.menu!
    const found = editor.doc.secoes.flatMap((section) => section.blocos).find((block) => block.tipo === menu.bloco)
    const def = editor.model.blocos[menu.bloco]?.fields.find((field) => field.path === menu.campo)
    const lockedBy = found ? editor.lockedBy(found.id) : null
    return (
        <section className="flex flex-col gap-3 border-t pt-4" aria-labelledby="landing-menu-titulo">
            <p id="landing-menu-titulo" className="text-sm font-semibold">
                Itens do menu
            </p>
            {!found || !def ? (
                <Note>{`O menu não está na página. Adicione o elemento "${editor.model.blocos[menu.bloco]?.label ?? "Menu"}" no topo para montar os itens.`}</Note>
            ) : (
                <>
                    {lockedBy && <Note tone="warning">{`${lockedBy} está editando o menu. Os itens voltam a ficar disponíveis quando a edição terminar.`}</Note>}
                    <FieldEditor block={found} def={def} base="" disabled={!editor.canEdit || Boolean(lockedBy)} />
                </>
            )}
        </section>
    )
}

function SectionNameField({ section }: { section: LandingSection }) {
    const editor = useLandingEditor()
    const op = (value: string) => ({ op: "set-section" as const, secao: section.id, campo: "rotuloMenu" as const, valor: value.trim() ? value : null })
    return (
        <SimpleText
            label="Nome da seção"
            optional
            max={editor.model.limites.rotuloMenu}
            value={section.rotuloMenu ?? ""}
            disabled={!editor.canEdit}
            check={(value) => editor.check([op(value)])}
            commit={(value, final) => editor.apply([op(value)], { label: "Nome da seção", key: `nome:${section.id}`, confirm: final })}
        />
    )
}

function StyleTab() {
    const editor = useLandingEditor()
    const found = editor.selection?.kind === "block" ? findBlock(editor.doc, editor.selection.id) : null
    if (!found) return <Empty text="Selecione um texto na prévia para mudar fonte, cor, peso, tamanho, altura de linha e alinhamento." />
    const block = found.block
    if (!editor.model.blocos[block.tipo]?.estilo) return <Empty text="Este elemento não tem estilo de texto." />
    const set = (campo: "fonte" | "cor" | "peso" | "tamanho" | "alturaLinha" | "alinhamento", valor: unknown, label: string) => editor.apply([{ op: "set-style", bloco: block.id, campo, valor }], { label, confirm: true })
    const disabled = !editor.canEdit
    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm font-semibold">{targetLabel(editor.model, editor.doc, block.id)}</p>
            <OptionSelect label="Fonte" value={block.estilo.fonte} options={editor.model.fontes.map((font) => ({ value: font.token, label: font.label }))} disabled={disabled} onChange={(next) => set("fonte", next, "Fonte")} />
            <PaletteControl label="Cor (paleta do tema)" value={block.estilo.cor} colors={editor.model.cores} disabled={disabled} onChange={(next) => set("cor", next, "Cor do texto")} />
            <OptionSelect label="Peso" value={block.estilo.peso} options={LANDING_FONT_WEIGHTS.map((value) => ({ value, label: LANDING_FONT_WEIGHT_LABELS[value] }))} disabled={disabled} onChange={(next) => set("peso", next, "Peso do texto")} />
            <OptionSelect
                label={`Tamanho · ${deviceLabel(editor.device)}`}
                value={valueForDevice(block.estilo.tamanho, editor.device).value}
                options={LANDING_TEXT_SIZES.map((value) => ({ value, label: LANDING_TEXT_SIZE_LABELS[value] }))}
                disabled={disabled}
                hint={editor.device === "desktop" ? "No desktop, vale a partir da tela larga; sem escolha, usa o do celular." : undefined}
                onChange={(next) => set("tamanho", withDeviceValue(block.estilo.tamanho, editor.device, next), "Tamanho do texto")}
            />
            <OptionSelect label="Altura de linha" value={block.estilo.alturaLinha} options={LANDING_LINE_HEIGHTS.map((value) => ({ value, label: LANDING_LINE_HEIGHT_LABELS[value] }))} disabled={disabled} onChange={(next) => set("alturaLinha", next, "Altura de linha")} />
            <OptionSelect label="Alinhamento" value={block.estilo.alinhamento} options={LANDING_TEXT_ALIGNS.map((value) => ({ value, label: LANDING_TEXT_ALIGN_LABELS[value] }))} disabled={disabled} onChange={(next) => set("alinhamento", next, "Alinhamento")} />
        </div>
    )
}

function SearchPreview({ title, description }: { title: string; description: string }) {
    return (
        <div className="flex flex-col gap-0.5 rounded-md border bg-background p-3" aria-label="Prévia na busca">
            <span className="text-xs text-muted-foreground">Prévia na busca</span>
            <span className="truncate text-base text-primary">{title || "Sem título"}</span>
            <span className="line-clamp-2 text-xs text-muted-foreground">{description || "Sem descrição"}</span>
        </div>
    )
}

function PageTab() {
    const editor = useLandingEditor()
    const menuSections = editor.doc.secoes.filter((section) => editor.model.secoes[section.tipo]?.menu)
    const moveSection = (section: LandingSection, delta: number) => {
        const index = editor.doc.secoes.findIndex((item) => item.id === section.id)
        editor.apply([{ op: "move-section", secao: section.id, indice: index + delta }], { label: "Mover seção", confirm: true })
    }
    return (
        <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-3" aria-labelledby="landing-seo-titulo">
                <p id="landing-seo-titulo" className="text-sm font-semibold">
                    Buscadores
                </p>
                <SeoField field="titulo" label="Título nos buscadores" max={editor.model.limites.seoTitulo} />
                <SeoField field="descricao" label="Descrição nos buscadores" max={editor.model.limites.seoDescricao} />
                <SearchPreview title={editor.doc.seo.titulo} description={editor.doc.seo.descricao} />
            </section>
            {editor.model.menu ? <MenuItems /> : null}
            {!editor.model.menu && menuSections.length > 0 && (
                <section className="flex flex-col gap-3 border-t pt-4" aria-labelledby="landing-menu-titulo">
                    <p id="landing-menu-titulo" className="text-sm font-semibold">
                        Nomes no menu
                    </p>
                    {menuSections.map((section) => (
                        <MenuField key={section.id} section={section} />
                    ))}
                </section>
            )}
            <section className="flex flex-col gap-2 border-t pt-4" aria-labelledby="landing-secoes-titulo">
                <p id="landing-secoes-titulo" className="text-sm font-semibold">
                    Seções da página
                </p>
                <ol className="flex flex-col gap-1">
                    {editor.doc.secoes.map((section, index) => {
                        const movable = sectionMovable(editor.model, section)
                        const neighbors = (delta: number) => {
                            const other = editor.doc.secoes[index + delta]
                            return Boolean(other) && sectionMovable(editor.model, other)
                        }
                        return (
                            <li key={section.id} className="flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-muted">
                                <button type="button" className="flex min-w-0 items-center gap-2 text-left text-sm" onClick={() => editor.select({ kind: "section", id: section.id })}>
                                    {section.visivel ? <Eye aria-hidden className="size-3.5 shrink-0 text-muted-foreground" /> : <EyeOff aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />}
                                    <span className="truncate">{sectionLabel(editor.model, section)}</span>
                                </button>
                                {editor.canEdit && movable && (
                                    <span className="flex gap-1">
                                        <Button type="button" size="icon" variant="ghost" className="size-6" aria-label={`Subir a seção ${sectionLabel(editor.model, section)}`} disabled={!neighbors(-1)} onClick={() => moveSection(section, -1)}>
                                            <ArrowUp aria-hidden className="size-3.5" />
                                        </Button>
                                        <Button type="button" size="icon" variant="ghost" className="size-6" aria-label={`Descer a seção ${sectionLabel(editor.model, section)}`} disabled={!neighbors(1)} onClick={() => moveSection(section, 1)}>
                                            <ArrowDown aria-hidden className="size-3.5" />
                                        </Button>
                                    </span>
                                )}
                            </li>
                        )
                    })}
                </ol>
            </section>
            <PageMotionPanel />
        </div>
    )
}

function SeoField({ field, label, max }: { field: "titulo" | "descricao"; label: string; max: number }) {
    const editor = useLandingEditor()
    return (
        <SimpleText
            label={label}
            max={max}
            value={editor.doc.seo[field]}
            multiline={field === "descricao"}
            disabled={!editor.canEdit}
            check={(value) => editor.check([{ op: "set-seo", campo: field, valor: value }])}
            commit={(value, final) => editor.apply([{ op: "set-seo", campo: field, valor: value }], { label, key: `seo:${field}`, confirm: final })}
        />
    )
}

function MenuField({ section }: { section: LandingSection }) {
    const editor = useLandingEditor()
    const op = (value: string) => ({ op: "set-section" as const, secao: section.id, campo: "rotuloMenu" as const, valor: value })
    return (
        <SimpleText
            label={editor.model.secoes[section.tipo]?.label ?? "Seção"}
            max={editor.model.limites.rotuloMenu}
            value={section.rotuloMenu ?? ""}
            disabled={!editor.canEdit}
            check={(value) => editor.check([op(value)])}
            commit={(value, final) => editor.apply([op(value)], { label: "Nome no menu", key: `menu:${section.id}`, confirm: final })}
        />
    )
}

function SimpleText({ label, value, max, multiline, optional, disabled, check, commit }: { label: string; value: string; max: number; multiline?: boolean; optional?: boolean; disabled: boolean; check(value: string): string | null; commit(value: string, final: boolean): boolean }) {
    const id = useId()
    const [local, setLocal] = useState(value)
    const [focused, setFocused] = useState(false)
    const [error, setError] = useState<string | null>(null)
    useEffect(() => {
        if (!focused) setLocal(value)
    }, [value, focused])
    const change = (next: string) => {
        setLocal(next)
        const problem = check(next)
        setError(problem)
        if (!problem) commit(next, false)
    }
    const common = {
        id,
        value: local,
        disabled,
        "aria-invalid": Boolean(error) || undefined,
        "aria-describedby": `${id}-info`,
        onFocus: () => setFocused(true),
        onBlur: () => {
            setFocused(false)
            if (!check(local)) commit(local, true)
            else {
                setLocal(value)
                setError(null)
            }
        },
    }
    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={id}>
                {label}
                {optional ? <span className="font-normal text-muted-foreground"> (opcional)</span> : null}
            </Label>
            {multiline ? <Textarea {...common} rows={3} onChange={(event) => change(event.target.value)} /> : <Input {...common} onChange={(event) => change(event.target.value)} />}
            <p id={`${id}-info`} className={cn("flex justify-between gap-2 text-xs", error ? "text-destructive" : local.trim().length > max ? "text-destructive" : "text-muted-foreground")}>
                <span>{error ?? ""}</span>
                <span className="tabular-nums">
                    {local.trim().length}/{max}
                </span>
            </p>
        </div>
    )
}

function HistoryTab() {
    const editor = useLandingEditor()
    const queryClient = useQueryClient()
    const [viewing, setViewing] = useState<number | null>(null)
    const [restoring, setRestoring] = useState<number | null>(null)
    const restore = async (versao: number) => {
        if (editor.hasUnsaved()) {
            toast.warning("Aguarde o rascunho terminar de salvar para restaurar uma versão.")
            return
        }
        setRestoring(versao)
        try {
            const draft = await landingEditorApi.restore(versao)
            editor.resetDraft({ documento: draft.documento, revisao: draft.revisao })
            toast.success(`Versão ${versao} restaurada no rascunho. Publique para que ela volte a valer.`)
            setViewing(null)
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.state() })
        } catch (error) {
            toast.error(apiErrorMessage(error, "Não foi possível restaurar a versão."))
        } finally {
            setRestoring(null)
        }
    }
    const draftHistory = editor.state.rascunho?.historico ?? []
    return (
        <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-2" aria-labelledby="landing-versoes-titulo">
                <p id="landing-versoes-titulo" className="text-sm font-semibold">
                    Versões publicadas
                </p>
                {editor.state.historico.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhuma versão publicada: a página usa o conteúdo de fábrica.</p>
                ) : (
                    <ul className="divide-y rounded-md border">
                        {editor.state.historico.map((item) => (
                            <li key={item.versao} className="flex flex-col gap-1 px-3 py-2">
                                <span className="flex items-center gap-2 text-sm font-medium">
                                    Versão {item.versao}
                                    {item.versao === editor.state.vigente?.versao && <Badge variant="success">Vigente</Badge>}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {formatDateTime(item.publicadoEm)}
                                    {item.publicadoPorNome ? ` · ${item.publicadoPorNome}` : ""}
                                    {item.notas ? ` · ${item.notas}` : ""}
                                </span>
                                <span className="flex gap-1">
                                    <Button type="button" size="sm" variant="ghost" aria-label={`Ver versão ${item.versao}`} onClick={() => setViewing(item.versao)}>
                                        <Eye aria-hidden />
                                        Ver
                                    </Button>
                                    {editor.canEdit && (
                                        <Button type="button" size="sm" variant="ghost" aria-label={`Restaurar a versão ${item.versao} no rascunho`} disabled={restoring === item.versao} onClick={() => void restore(item.versao)}>
                                            <ArchiveRestore aria-hidden />
                                            {restoring === item.versao ? "Restaurando…" : "Restaurar no rascunho"}
                                        </Button>
                                    )}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
            {editor.canEdit && (
                <section className="flex flex-col gap-2 border-t pt-4" aria-labelledby="landing-rascunho-historico">
                    <p id="landing-rascunho-historico" className="text-sm font-semibold">
                        Histórico do rascunho
                    </p>
                    {draftHistory.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Nenhuma alteração confirmada ainda.</p>
                    ) : (
                        <ul className="flex flex-col gap-2">
                            {draftHistory.slice(0, 50).map((entry, index) => (
                                <li key={`${entry.em}-${index}`} className="text-xs">
                                    <span className="block text-foreground">{entry.descricao}</span>
                                    <span className="text-muted-foreground">
                                        {formatDateTime(entry.em)}
                                        {entry.porNome ? ` · ${entry.porNome}` : ""}
                                    </span>
                                    {entry.pedido && <span className="mt-0.5 block italic text-muted-foreground">Pedido: “{entry.pedido}”</span>}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}
            <VersionDialog versao={viewing} onClose={() => setViewing(null)} onRestore={editor.canEdit ? (versao) => void restore(versao) : undefined} restoring={restoring} />
        </div>
    )
}

export function SidePanel({ aiChosen, onAiChosen }: { aiChosen: Set<string>; onAiChosen(next: Set<string>): void }) {
    const editor = useLandingEditor()
    const base = editor.model.movimentos ? TABS : TABS.filter((tab) => tab.value !== "movimento")
    const tabs = editor.abilities.ia && editor.canEdit ? [...base, { value: "ia" as const, label: "IA" }] : base
    return (
        <aside className="flex h-full min-h-0 w-full flex-col border-l bg-card" aria-label="Painel do editor">
            <div className="border-b p-2">
                <OptionTabs options={tabs} value={editor.panelTab} onChange={editor.setPanelTab} aria-label="Painel" size="xs" className="w-full" />
            </div>
            {/* `relative`: campos posicionados (ex.: o `<select>` escondido do Radix) rolam com o painel e ficam presos nele. */}
            <div className="relative min-h-0 flex-1 overflow-y-auto p-4" data-testid="landing-side-panel-scroll">
                {editor.panelTab === "elemento" && <ElementTab />}
                {editor.panelTab === "estilo" && <StyleTab />}
                {editor.panelTab === "movimento" && <MotionTab />}
                {editor.panelTab === "pagina" && <PageTab />}
                {editor.panelTab === "historico" && <HistoryTab />}
                {editor.panelTab === "ia" && <PageDesignerPanel chosen={aiChosen} onChosen={onAiChosen} />}
            </div>
        </aside>
    )
}
