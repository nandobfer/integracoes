import * as React from 'react';

/**
 * Central inteira a partir do registro: a lista (`/integracoes`), a página de cada integração e as
 * páginas próprias declaradas pelos adaptadores (`pages`). O app monta UMA página catch-all
 * (`/integracoes/[[...slug]]`) e, no servidor, resolve redirecionamentos e 404 com `registry.match`.
 */
declare function IntegrationsCentral({ slug }: {
    slug: readonly string[];
}): React.JSX.Element;

export { IntegrationsCentral };
