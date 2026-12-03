"use client"

import { Controller, useWatch, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form"
import { AnimatePresence, motion } from "framer-motion"
import { Field } from "../../../../../../react/ui/field"
import { Input } from "../../../../../../react/ui/input"
import { Label } from "../../../../../../react/ui/label"
import { Switch } from "../../../../../../react/ui/switch"
import { Textarea } from "../../../../../../react/ui/textarea"
import type { AiCustomEndUserId } from "../../../../custom/pure"

export interface CustomProviderFormModel {
    id: string
    label?: string
    inputUsdPerM?: number
    outputUsdPerM?: number
}

/** Valores do formulário do diálogo do provedor customizado (`customProviderFormSchema`). */
export interface CustomProviderFormValues {
    name: string
    baseUrl: string
    manualModels: CustomProviderFormModel[]
    endUserId: AiCustomEndUserId
    extraBodyText: string
}

interface CustomProviderRequestFieldsProps {
    control: Control<CustomProviderFormValues>
    register: UseFormRegister<CustomProviderFormValues>
    errors: FieldErrors<CustomProviderFormValues>
}

/**
 * Seção "Corpo da requisição" do provedor customizado (OPE-251): o identificador do usuário final (o app decide quem é;
 * vai só o SHA-256) e os parâmetros extras em JSON, mesclados no corpo de toda geração.
 */
export function CustomProviderRequestFields({ control, register, errors }: CustomProviderRequestFieldsProps) {
    const enabled = useWatch({ control, name: "endUserId.enabled" }) === true
    return (
        <div className="space-y-3" data-slot="custom-provider-request">
            <div>
                <p className="text-xs font-semibold">Corpo da requisição</p>
                <p className="text-xs text-muted-foreground">Campos extras enviados em toda geração deste provedor (o “Testar conexão” continua só com GET /models).</p>
            </div>
            <Controller
                control={control}
                name="endUserId.enabled"
                render={({ field }) => (
                    <div className="space-y-1.5">
                        <Label htmlFor="custom-provider-end-user">Enviar identificador do usuário final</Label>
                        <div className="flex min-h-10 items-center gap-3">
                            <Switch id="custom-provider-end-user" checked={field.value === true} onCheckedChange={field.onChange} />
                            <span className="text-xs text-muted-foreground">
                                Um valor estável por usuário final, sempre em hash SHA-256 (nunca o id, e-mail ou nome). Quem é o usuário final é decidido pelo app.
                            </span>
                        </div>
                    </div>
                )}
            />
            <AnimatePresence initial={false}>
                {enabled && (
                    <motion.div key="end-user-field" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.18 }}>
                        <Field id="custom-provider-end-user-field" label="Nome do campo *" error={errors.endUserId?.field?.message}>
                            <Input id="custom-provider-end-user-field" placeholder="safety_identifier" spellCheck={false} {...register("endUserId.field")} />
                        </Field>
                    </motion.div>
                )}
            </AnimatePresence>
            <Field id="custom-provider-extra-body" label="Parâmetros extras (JSON)" error={errors.extraBodyText?.message}>
                <Textarea id="custom-provider-extra-body" rows={4} spellCheck={false} vim={false} className="font-mono text-xs" placeholder={'{ "metadata": { "app": "meu-app" } }'} {...register("extraBodyText")} />
                <p className="text-xs text-muted-foreground">Objeto JSON mesclado no corpo de toda geração. Não coloque segredos aqui: o valor fica visível nesta tela.</p>
            </Field>
        </div>
    )
}
