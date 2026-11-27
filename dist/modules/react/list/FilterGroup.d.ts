import * as React from 'react';
import { ReactNode } from 'react';

interface FilterGroupProps {
    label: string;
    children: ReactNode;
    className?: string;
}
declare function FilterGroup({ label, children, className }: FilterGroupProps): React.JSX.Element;

export { FilterGroup };
