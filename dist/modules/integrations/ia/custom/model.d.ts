import { Model } from 'mongoose';
import { AiCustomModel } from './pure.js';
import 'zod';
import '../../../core/definition.js';
import '../../../core/crons.js';
import '../../../core/schedule.js';
import '../../../core/fields.js';

/** Cadastro dos provedores de IA customizados (`ai_custom_providers`); a configuração fica em `integration_configs`. */
interface IAiCustomProvider {
    slug: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    createdBy: string;
    updatedBy: string;
    createdAt: Date;
    updatedAt: Date;
}
declare const AiCustomProvider: Model<IAiCustomProvider>;

export { AiCustomProvider, type IAiCustomProvider };
