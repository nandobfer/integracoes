import { type LandingDevice, type LandingResponsive, type LandingSpacingStep } from "../../document/tokens";
export declare const deviceLabel: (device: LandingDevice) => "Desktop" | "Celular";
/** Valor no modo atual: no desktop, o `lg` (ou o herdado do celular). */
export declare function valueForDevice<T>(value: LandingResponsive<T>, device: LandingDevice): {
    value: T | null;
    inherited: boolean;
};
export declare function withDeviceValue<T>(value: LandingResponsive<T>, device: LandingDevice, next: T | null): LandingResponsive<T>;
export declare function SpacingControl({ label, value, device, steps, disabled, onChange, onDefault }: {
    label: string;
    value: LandingResponsive<string>;
    device: LandingDevice;
    steps: readonly LandingSpacingStep[];
    disabled?: boolean;
    onChange(next: LandingResponsive<string>): void;
    onDefault(): void;
}): import("react").JSX.Element;
/** Tamanho por token (logo, imagem, ícone...), com o valor do modo ativo e o "Padrão". */
export declare function SizeControl({ label, value, device, options, disabled, onChange, onDefault, hint }: {
    label: string;
    value: LandingResponsive<string>;
    device: LandingDevice;
    options: readonly {
        token: string;
        label: string;
    }[];
    disabled?: boolean;
    onChange(next: LandingResponsive<string>): void;
    onDefault(): void;
    hint?: string;
}): import("react").JSX.Element;
export declare function OptionSelect<T extends string | number>({ label, value, options, disabled, onChange, hint }: {
    label: string;
    value: T | null;
    options: readonly {
        value: T;
        label: string;
    }[];
    disabled?: boolean;
    onChange(next: T | null): void;
    hint?: string;
}): import("react").JSX.Element;
/** Cores da paleta do tema como amostras (só tokens: `bg-{token}`). */
export declare function PaletteControl({ label, value, colors, disabled, onChange }: {
    label: string;
    value: string | null;
    colors: readonly {
        token: string;
        label: string;
    }[];
    disabled?: boolean;
    onChange(next: string | null): void;
}): import("react").JSX.Element;
