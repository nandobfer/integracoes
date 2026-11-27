import * as React from 'react';

interface CadastroTableSkeletonProps {
    columns?: number;
    rows?: number;
    className?: string;
}
declare function CadastroTableSkeleton({ columns, rows, className }: CadastroTableSkeletonProps): React.JSX.Element;

export { CadastroTableSkeleton };
