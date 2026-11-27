import { type LucideIcon } from "lucide-react";
import { type DateRangeValue } from "./date-range-calendar";
/**
 * Filtro de período padrão do app — cópia do `PresetDateRangeFilter` do Smart Desk (filtro
 * "Data Disparo" das notificações), com date-fns. Botão com o período, popover com "Período
 * personalizado" (calendário de intervalo) e "Atalhos". Todo filtro/componente de janela de data
 * usa este componente dentro de um `FilterGroup`.
 *
 * Atalhos: por padrão Hoje, Última semana e Último mês (`DEFAULT_DATE_PRESETS`). Para personalizar,
 * passe `presets` — monte com os prontos (`DATE_PRESET.today`, ...) ou crie com `lastDaysPreset`.
 */
export type { DateRangeValue } from "./date-range-calendar";
export interface DatePreset {
    key: string;
    label: string;
    icon: LucideIcon;
    getRange: () => DateRangeValue;
}
/** Atalho "últimos N dias" (de hoje − N até hoje). */
export declare const lastDaysPreset: (days: number, label?: string, icon?: LucideIcon) => DatePreset;
export declare const DATE_PRESET: {
    today: {
        key: string;
        label: string;
        icon: import("react").ForwardRefExoticComponent<Omit<import("lucide-react").LucideProps, "ref"> & import("react").RefAttributes<SVGSVGElement>>;
        getRange: () => {
            startDate: string;
            endDate: string;
        };
    };
    week: DatePreset;
    month: {
        key: string;
        label: string;
        icon: import("react").ForwardRefExoticComponent<Omit<import("lucide-react").LucideProps, "ref"> & import("react").RefAttributes<SVGSVGElement>>;
        getRange: () => {
            startDate: string;
            endDate: string;
        };
    };
};
export declare const DEFAULT_DATE_PRESETS: readonly DatePreset[];
interface PresetDateRangeFilterProps {
    startDate: string;
    endDate: string;
    onChange: (next: DateRangeValue) => void;
    emptyLabel?: string;
    /** Atalhos da tela; padrão: Hoje, Última semana, Último mês. `[]` esconde a seção. */
    presets?: readonly DatePreset[];
    className?: string;
}
export declare function PresetDateRangeFilter({ startDate, endDate, onChange, emptyLabel, presets, className }: PresetDateRangeFilterProps): import("react").JSX.Element;
