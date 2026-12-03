import { type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import type { AiCustomEndUserId } from "../../../../custom/pure";
export interface CustomProviderFormModel {
    id: string;
    label?: string;
    inputUsdPerM?: number;
    outputUsdPerM?: number;
}
/** Valores do formulário do diálogo do provedor customizado (`customProviderFormSchema`). */
export interface CustomProviderFormValues {
    name: string;
    baseUrl: string;
    manualModels: CustomProviderFormModel[];
    endUserId: AiCustomEndUserId;
    extraBodyText: string;
}
interface CustomProviderRequestFieldsProps {
    control: Control<CustomProviderFormValues>;
    register: UseFormRegister<CustomProviderFormValues>;
    errors: FieldErrors<CustomProviderFormValues>;
}
/**
 * Seção "Corpo da requisição" do provedor customizado (OPE-251): o identificador do usuário final (o app decide quem é;
 * vai só o SHA-256) e os parâmetros extras em JSON, mesclados no corpo de toda geração.
 */
export declare function CustomProviderRequestFields({ control, register, errors }: CustomProviderRequestFieldsProps): import("react").JSX.Element;
export {};
