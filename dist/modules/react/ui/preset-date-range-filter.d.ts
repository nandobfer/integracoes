import * as React from 'react';
import * as lucide_react from 'lucide-react';
import { LucideIcon } from 'lucide-react';
import { DateRangeValue } from './date-range-calendar.js';

interface DatePreset {
    key: string;
    label: string;
    icon: LucideIcon;
    getRange: () => DateRangeValue;
}
/** Atalho "últimos N dias" (de hoje − N até hoje). */
declare const lastDaysPreset: (days: number, label?: string, icon?: LucideIcon) => DatePreset;
declare const DATE_PRESET: {
    today: {
        key: string;
        label: string;
        icon: React.ForwardRefExoticComponent<Omit<lucide_react.LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>>;
        getRange: () => {
            startDate: string;
            endDate: string;
        };
    };
    week: DatePreset;
    month: {
        key: string;
        label: string;
        icon: React.ForwardRefExoticComponent<Omit<lucide_react.LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>>;
        getRange: () => {
            startDate: string;
            endDate: string;
        };
    };
};
declare const DEFAULT_DATE_PRESETS: readonly DatePreset[];
interface PresetDateRangeFilterProps {
    startDate: string;
    endDate: string;
    onChange: (next: DateRangeValue) => void;
    emptyLabel?: string;
    /** Atalhos da tela; padrão: Hoje, Última semana, Último mês. `[]` esconde a seção. */
    presets?: readonly DatePreset[];
    className?: string;
}
declare function PresetDateRangeFilter({ startDate, endDate, onChange, emptyLabel, presets, className }: PresetDateRangeFilterProps): React.JSX.Element;

export { DATE_PRESET, DEFAULT_DATE_PRESETS, type DatePreset, DateRangeValue, PresetDateRangeFilter, lastDaysPreset };
