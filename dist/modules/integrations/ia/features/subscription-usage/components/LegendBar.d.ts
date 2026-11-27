import * as React from 'react';

/** Marca da legenda no desenho do Console: barrinha vertical cheia (séries) ou pontilhada (teto mensal). */
declare function LegendBar({ color, dotted }: {
    color: string;
    dotted?: boolean;
}): React.JSX.Element;

export { LegendBar };
