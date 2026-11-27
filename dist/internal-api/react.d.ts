import { ComponentType } from 'react';
import { a as IntegrationEditorFormProps, I as IntegrationClientAdapter } from '../adapter-8WtV10Bi.js';
import 'zod';

/** Editor padrão da API interna; `cards`: o card de tokens de sistema do app (abaixo da documentação). */
declare function internalApiClient(options?: {
    cards?: ComponentType<IntegrationEditorFormProps>;
}): IntegrationClientAdapter;

export { internalApiClient };
