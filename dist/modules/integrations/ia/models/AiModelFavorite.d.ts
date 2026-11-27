import { Model } from 'mongoose';

/**
 * Modelos de IA favoritos de um usuário do app (`ai_model_favorites`): a estrela das buscas de modelo.
 * A chave é o par `provider` + `model` (ids de provedores diferentes podem coincidir), único por usuário.
 */
interface IAiModelFavorite {
    userId: string;
    provider: string;
    model: string;
    createdAt: Date;
}
declare const AiModelFavorite: Model<IAiModelFavorite>;

export { AiModelFavorite, type IAiModelFavorite };
