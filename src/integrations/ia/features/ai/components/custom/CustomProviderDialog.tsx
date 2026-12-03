"use client"

import { useEffect } from "react"
import { useFieldArray, useForm, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AnimatePresence, motion } from "framer-motion"
import { Loader2, Plus, Trash2 } from "lucide-react"
import { Button } from "../../../../../../react/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../../../react/ui/dialog"
import { Field } from "../../../../../../react/ui/field"
import { Input } from "../../../../../../react/ui/input"
import { customProviderFormSchema, DEFAULT_AI_CUSTOM_END_USER_ID, parseExtraBodyText, type AiCustomProviderDto } from "../../../../custom/pure"
import { useCreateAiCustomProvider, useUpdateAiCustomProvider } from "../../hooks/useAiCustomProviders"
import { CustomProviderRequestFields, type CustomProviderFormValues } from "./CustomProviderRequestFields"

type FormValues = CustomProviderFormValues

const EMPTY: FormValues = { name: "", baseUrl: "", manualModels: [], endUserId: { ...DEFAULT_AI_CUSTOM_END_USER_ID }, extraBodyText: "" }

function valuesOf(target: AiCustomProviderDto): FormValues {
    return {
        name: target.name,
        baseUrl: target.baseUrl,
        manualModels: target.manualModels.map((model) => ({ ...model })),
        endUserId: { ...target.endUserId },
        extraBodyText: target.extraBody ? JSON.stringify(target.extraBody, null, 2) : "",
    }
}

interface CustomProviderDialogProps {
    /** `null` = novo provedor; um provedor = editar nome, URL, modelos manuais e o corpo da requisição. */
    target: AiCustomProviderDto | null
    open: boolean
    onOpenChange: (open: boolean) => void
}

const price = (value: unknown) => (value === "" || value === null || value === undefined || Number.isNaN(value) ? undefined : Number(value))

/**
 * Adicionar ou editar um provedor customizado OpenAI compatible: nome, URL base (com `/v1` quando o
 * servidor usa) e modelos cadastrados à mão (para servidores sem `GET /models`), cada um com preço
 * opcional em US$ por 1M de tokens, e o corpo da requisição (identificador do usuário final e parâmetros extras). Sem
 * `<form>`: o diálogo é filho do formulário da página.
 */
export function CustomProviderDialog({ target, open, onOpenChange }: CustomProviderDialogProps) {
    const editing = target !== null
    const create = useCreateAiCustomProvider()
    const update = useUpdateAiCustomProvider(target?.slug ?? "")
    const pending = create.isPending || update.isPending
    const form = useForm<FormValues>({
        resolver: zodResolver(customProviderFormSchema) as unknown as Resolver<FormValues>,
        mode: "onChange",
        defaultValues: EMPTY,
    })
    const models = useFieldArray({ control: form.control, name: "manualModels" })
    const { errors } = form.formState

    useEffect(() => {
        if (!open) return
        form.reset(target ? valuesOf(target) : EMPTY)
    }, [open, target, form])

    const submit = form.handleSubmit(async (values) => {
        // O schema do formulário já validou o texto; aqui ele só vira o objeto da API.
        const extra = parseExtraBodyText(values.extraBodyText)
        const input = {
            name: values.name,
            baseUrl: values.baseUrl,
            manualModels: values.manualModels.map((model) => ({ id: model.id, ...(model.label ? { label: model.label } : {}), inputUsdPerM: price(model.inputUsdPerM), outputUsdPerM: price(model.outputUsdPerM) })),
            endUserId: values.endUserId,
            extraBody: extra.ok ? extra.value : null,
        }
        const done = editing ? await update.mutateAsync(input).then(() => true, () => false) : await create.mutateAsync(input).then(() => true, () => false)
        if (done) onOpenChange(false)
    })

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.key !== "Enter" || (event.target as HTMLElement).tagName === "TEXTAREA") return
        event.preventDefault()
        event.stopPropagation()
        void submit()
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{editing ? `Editar “${target.name}”` : "Adicionar provedor customizado"}</DialogTitle>
                    <DialogDescription>
                        Qualquer servidor compatível com a API da OpenAI (Chat Completions). A lista de modelos vem de <code>GET {"{URL base}"}/models</code>; cadastre à mão os modelos que o servidor não lista. As chaves de API ficam na página do provedor.
                    </DialogDescription>
                </DialogHeader>
                <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1" onKeyDown={onKeyDown}>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="custom-provider-name" label="Nome *" error={errors.name?.message}>
                            <Input id="custom-provider-name" placeholder="Ex.: OpenRouter" autoFocus {...form.register("name")} />
                        </Field>
                        <Field id="custom-provider-url" label="URL base *" error={errors.baseUrl?.message}>
                            <Input id="custom-provider-url" placeholder="https://api.exemplo.com/v1" spellCheck={false} {...form.register("baseUrl")} />
                        </Field>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <p className="text-xs font-semibold">Modelos cadastrados à mão</p>
                                <p className="text-xs text-muted-foreground">Preços opcionais em US$ por 1M de tokens; sem preço, o consumo mostra só os tokens.</p>
                            </div>
                            <Button type="button" size="sm" variant="outline" className="gap-1.5 bg-transparent" onClick={() => models.append({ id: "" })}>
                                <Plus className="h-4 w-4" aria-hidden />
                                Adicionar modelo
                            </Button>
                        </div>
                        <ul className="space-y-2">
                            <AnimatePresence initial={false}>
                                {models.fields.map((field, index) => (
                                    <motion.li
                                        key={field.id}
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.18 }}
                                        className="grid items-end gap-2 rounded-md border p-2 sm:grid-cols-[2fr_2fr_1fr_1fr_auto]"
                                        data-slot="custom-model-row"
                                    >
                                        <Field id={`custom-model-id-${index}`} label="Id do modelo *" error={errors.manualModels?.[index]?.id?.message}>
                                            <Input id={`custom-model-id-${index}`} placeholder="ex.: llama-3.1-70b" spellCheck={false} {...form.register(`manualModels.${index}.id`)} />
                                        </Field>
                                        <Field id={`custom-model-label-${index}`} label="Rótulo">
                                            <Input id={`custom-model-label-${index}`} placeholder="Opcional" {...form.register(`manualModels.${index}.label`)} />
                                        </Field>
                                        <Field id={`custom-model-in-${index}`} label="Entrada (US$)" error={errors.manualModels?.[index]?.inputUsdPerM?.message}>
                                            <Input id={`custom-model-in-${index}`} type="number" step="any" min={0} {...form.register(`manualModels.${index}.inputUsdPerM`, { setValueAs: price })} />
                                        </Field>
                                        <Field id={`custom-model-out-${index}`} label="Saída (US$)" error={errors.manualModels?.[index]?.outputUsdPerM?.message}>
                                            <Input id={`custom-model-out-${index}`} type="number" step="any" min={0} {...form.register(`manualModels.${index}.outputUsdPerM`, { setValueAs: price })} />
                                        </Field>
                                        <Button type="button" size="icon" variant="ghost" aria-label={`Remover o modelo ${index + 1}`} onClick={() => models.remove(index)}>
                                            <Trash2 className="h-4 w-4" aria-hidden />
                                        </Button>
                                    </motion.li>
                                ))}
                            </AnimatePresence>
                        </ul>
                        {models.fields.length === 0 && <p className="text-xs text-muted-foreground">Nenhum modelo manual: valem os modelos de /models.</p>}
                    </div>
                    <CustomProviderRequestFields control={form.control} register={form.register} errors={errors} />
                </div>
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
                        Cancelar
                    </Button>
                    <Button type="button" className="gap-1.5" disabled={pending || !form.formState.isValid} onClick={() => void submit()}>
                        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                        {editing ? "Salvar" : "Adicionar"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
