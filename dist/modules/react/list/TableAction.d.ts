type TableActionType = "edit" | "create" | "delete" | "visualize" | "test" | "debug" | "link";
interface TableActionProps {
    type: TableActionType;
    onClick: () => void;
    disabled?: boolean;
    disabledReason?: string;
    /** `sm`: botão menor, para painéis compactos (ex.: submenu da sidebar). */
    size?: "default" | "sm";
}
export declare function TableAction({ type, onClick, disabled, disabledReason, size }: TableActionProps): import("react").JSX.Element;
export {};
