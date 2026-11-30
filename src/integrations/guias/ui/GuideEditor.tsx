"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { FormProvider, useFieldArray, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AnimatePresence, motion } from "framer-motion"
import { Monitor, Plus, Save, Send, Undo2 } from "lucide-react"
import { Button } from "../../../react/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../react/ui/dialog"
import { Input } from "../../../react/ui/input"
import { Label } from "../../../react/ui/label"
import { SortableList } from "../../../react/ui/sortable-list"
import { Switch } from "../../../react/ui/switch"
import { Textarea } from "../../../react/ui/textarea"
import { GUIDE_LIMITS, GUIDE_MESSAGES, guideContentKey, newGuideStep, sameGuideContentBy, type GuideContent, type GuideContentInput, type GuideDetailDto } from "../index"
import { useDiscardGuideDraft, usePublishGuide, useSaveGuideDraft } from "./hooks"
import { newStepId, Notice, useGuiasOptions } from "./options"

/**
 * Publicar: nota opcional e "Mostrar de novo para quem já viu" (desligado: quem já viu não vê a versão nova sozinho;
 * ligado: aparece uma vez na próxima visita). Conteúdo igual ao vigente não publica.
 */
export function GuidePublishDialog({ open, onOpenChange, detail, content, onPublished }: { open: boolean; onOpenChange: (open: boolean) => void; detail: GuideDetailDto; content: () => GuideContent; onPublished: () => void }) {
    const { schemas } = useGuiasOptions()
    const publish = usePublishGuide(detail.id)
    const [notas, setNotas] = useState("")
    const [reexibir, setReexibir] = useState(false)
    const conteudo = open ? content() : null
    const unchanged = sameGuideContentBy(schemas.guideContentSchema, conteudo, detail.vigente?.conteudo)
    const next = (detail.historico[0]?.versao ?? 0) + 1

    const confirm = async () => {
        if (!conteudo || unchanged) return
        const done = await publish.mutateAsync({ rev: detail.rev, notas, reexibir, conteudo }).then(
            () => true,
            () => false,
        )
        if (!done) return
        setNotas("")
        setReexibir(false)
        onPublished()
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{`Publicar a versão ${next}?`}</DialogTitle>
                    <DialogDescription>A versão nova vira a vigente e vale na próxima abertura do guia. Versões publicadas não mudam.</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-3">
                    {unchanged && <Notice>{GUIDE_MESSAGES.unchanged}</Notice>}
                    <div className="space-y-2">
                        <Label htmlFor="guide-publish-notes">Resumo das mudanças (opcional)</Label>
                        <Textarea id="guide-publish-notes" value={notas} onChange={(event) => setNotas(event.target.value)} maxLength={GUIDE_LIMITS.notas} rows={3} />
                        <p className="text-right text-xs text-muted-foreground">{`${notas.length}/${GUIDE_LIMITS.notas}`}</p>
                    </div>
                    <label className="flex items-start gap-3 text-sm">
                        <Switch role="switch" aria-label="Mostrar de novo para quem já viu" checked={reexibir} onCheckedChange={setReexibir} />
                        <span className="flex flex-col">
                            <span className="font-medium">Mostrar de novo para quem já viu</span>
                            <span className="text-muted-foreground">Ligado, a versão aparece uma vez na próxima visita de quem já viu o guia.</span>
                        </span>
                    </label>
                </div>
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button type="button" disabled={unchanged || publish.isPending} onClick={() => void confirm()}>
                        {publish.isPending ? "Publicando…" : `Publicar versão ${next}`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/**
 * Editor do guia, com o MESMO schema da API: título e passos (adicionar, remover e reordenar), com os campos de cada
 * passo do app. O rascunho fica no servidor (Salvar rascunho); Desfazer volta para a vigente; Publicar gera a versão
 * nova (o conteúdo do formulário). Prévia (quando o app oferece) abre a tela real com os realces.
 */
export function GuideEditor({ detail }: { detail: GuideDetailDto }) {
    const options = useGuiasOptions()
    const { schemas, StepFields, preview, UnsavedGuard: Guard, texts } = options
    const serverContent = detail.rascunho ?? detail.vigente?.conteudo ?? null
    const serverKey = guideContentKey(serverContent)
    // O conteúdo do servidor (não a revisão): ligar/desligar o guia muda `rev` sem mexer no formulário.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const base: GuideContent = useMemo(() => serverContent ?? { titulo: detail.rotaTitulo, passos: [newGuideStep(newStepId(options))] }, [serverKey])
    const baseKey = guideContentKey(base)
    const form = useForm<GuideContentInput, unknown, GuideContent>({ resolver: zodResolver(schemas.guideContentSchema), mode: "onChange", defaultValues: base })
    const steps = useFieldArray({ control: form.control, name: "passos", keyName: "_key" })
    const save = useSaveGuideDraft(detail.id)
    const discard = useDiscardGuideDraft(detail.id)
    const [publishing, setPublishing] = useState(false)
    const [previewing, setPreviewing] = useState(false)
    const { isDirty, errors, defaultValues } = form.formState
    // Conteúdo em que o formulário foi (re)iniciado; comparado pelos valores, sem depender do `isDirty` assíncrono.
    const formBaseKey = useRef(baseKey)
    const resetTo = (content: GuideContent) => {
        formBaseKey.current = guideContentKey(content)
        form.reset(content)
    }
    // O guia mudou no servidor enquanto havia edição não salva: avisa, não apaga.
    const conflict = isDirty && guideContentKey(defaultValues) !== baseKey

    useEffect(() => {
        if (formBaseKey.current === baseKey) return
        const values = guideContentKey(form.getValues())
        // Sem edição pendente (ou já igual ao servidor): acompanha o servidor.
        if (values === formBaseKey.current || values === baseKey) {
            formBaseKey.current = baseKey
            form.reset(base)
        }
    }, [base, baseKey, form])

    // Desfazer descarta também o que está no formulário: ele volta à vigente, sem aviso de conflito.
    const undoDraft = () =>
        discard.mutateAsync(detail.rev).then(
            () => detail.vigente && resetTo(detail.vigente.conteudo),
            () => undefined,
        )
    const saveDraft = () =>
        form.handleSubmit((conteudo) =>
            save.mutateAsync({ rev: detail.rev, conteudo }).then(
                () => resetTo(conteudo),
                () => undefined,
            ),
        )()
    const reorder = (ids: string[]) => {
        const current = form.getValues("passos")
        const byKey = new Map(steps.fields.map((field, index) => [field._key, current[index]!]))
        steps.replace(ids.map((key) => byKey.get(key)!).filter(Boolean))
    }

    return (
        <FormProvider {...form}>
            <div className="flex flex-col gap-4">
                <AnimatePresence initial={false}>
                    {conflict && (
                        <motion.div key="conflito" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                            <Notice
                                title="Este guia mudou enquanto você editava"
                                actions={
                                    <Button type="button" size="sm" variant="link" className="h-auto p-0" onClick={() => resetTo(base)}>
                                        Carregar o que está salvo
                                    </Button>
                                }
                            >
                                {texts?.conflictDescription ?? "Outra pessoa alterou o rascunho ou publicou. Suas alterações continuam aqui; salvar ou publicar agora substitui a mudança feita."}
                            </Notice>
                        </motion.div>
                    )}
                </AnimatePresence>
                <div className="space-y-2">
                    <Label htmlFor="guide-title">Título do guia</Label>
                    <Input id="guide-title" maxLength={GUIDE_LIMITS.tituloGuia} aria-invalid={Boolean(errors.titulo) || undefined} {...form.register("titulo")} />
                    {errors.titulo?.message ? <p className="text-xs text-destructive">{errors.titulo.message}</p> : <p className="text-xs text-muted-foreground">{texts?.titleHelper ?? "Aparece no painel do guia."}</p>}
                </div>
                <SortableList
                    items={steps.fields}
                    getId={(field) => field._key}
                    onReorder={reorder}
                    label="Passos do guia"
                    handleLabel={(field) => `Mover o passo ${steps.fields.indexOf(field) + 1}`}
                    handleTooltip="Arraste para reordenar"
                    renderItem={(field, drag) => <StepFields index={steps.fields.indexOf(field)} rota={detail.rota} handle={drag.handle} canRemove={steps.fields.length > 1} onRemove={() => steps.remove(steps.fields.indexOf(field))} />}
                />
                <AnimatePresence>
                    {errors.passos?.root?.message && (
                        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-destructive">
                            {errors.passos.root.message}
                        </motion.p>
                    )}
                </AnimatePresence>
                <div>
                    <Button type="button" size="sm" variant="outline" disabled={steps.fields.length >= GUIDE_LIMITS.passos} onClick={() => steps.append(newGuideStep(newStepId(options)))}>
                        <Plus aria-hidden />
                        Adicionar passo
                    </Button>
                </div>
                <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                    {detail.rascunho && detail.vigente && (
                        <Button type="button" variant="ghost" disabled={discard.isPending} onClick={() => void undoDraft()}>
                            <Undo2 aria-hidden />
                            Desfazer
                        </Button>
                    )}
                    {preview?.canOpen(detail.rota) && (
                        <Button type="button" variant="outline" onClick={() => setPreviewing(true)}>
                            <Monitor aria-hidden />
                            Prévia
                        </Button>
                    )}
                    <Button type="button" variant="outline" disabled={!isDirty || save.isPending} onClick={() => void saveDraft()}>
                        <Save aria-hidden />
                        {save.isPending ? "Salvando…" : "Salvar rascunho"}
                    </Button>
                    <Button type="button" onClick={() => void form.handleSubmit(() => setPublishing(true))()}>
                        <Send aria-hidden />
                        Publicar
                    </Button>
                </div>
            </div>
            <GuidePublishDialog open={publishing} onOpenChange={setPublishing} detail={detail} content={() => form.getValues() as GuideContent} onPublished={() => resetTo(form.getValues() as GuideContent)} />
            {preview && (
                <preview.Dialog
                    open={previewing}
                    rota={detail.rota}
                    title="Prévia do guia"
                    confirmLabel="Abrir prévia"
                    onOpenChange={setPreviewing}
                    onConfirm={(scope) => {
                        preview.open(detail.rota, scope, form.getValues() as GuideContent)
                        setPreviewing(false)
                    }}
                />
            )}
            {Guard && <Guard dirty={isDirty} onDiscard={() => resetTo(base)} />}
        </FormProvider>
    )
}
