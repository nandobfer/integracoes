import * as React from 'react';

type TableActionType = "edit" | "create" | "delete" | "visualize" | "test" | "debug" | "link";
interface TableActionProps {
    type: TableActionType;
    onClick: () => void;
    disabled?: boolean;
    disabledReason?: string;
    /** `sm`: botão menor, para painéis compactos (ex.: submenu da sidebar). */
    size?: "default" | "sm";
}
declare function TableAction({ type, onClick, disabled, disabledReason, size }: TableActionProps): React.JSX.Element;

export { TableAction };
