"use client";
import {
  acquireChannel,
  apiErrorMessage,
  appChannel,
  integrationsApi,
  isRealtimeAvailable,
  releaseChannel,
  unwrapApi
} from "./chunk-SYDHJBPP.js";

// src/integrations/ia/features/ai/hooks/useAiModelFavorites.ts
import { useCallback, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AI_MODEL_FAVORITES_QUERY_KEY, AI_MODEL_FAVORITES_UPDATED_EVENT } from "@nandobfer/integracoes/modules/integrations/ia/features/ai/model-favorites/constants";
var EMPTY = [];
var MUTATION_KEY = ["ai-model-favorites", "toggle"];
function useAiModelFavoritesRealtime() {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isRealtimeAvailable()) return;
    const name = appChannel();
    const channel = acquireChannel(name);
    const handler = () => void queryClient.invalidateQueries({ queryKey: AI_MODEL_FAVORITES_QUERY_KEY });
    channel.bind(AI_MODEL_FAVORITES_UPDATED_EVENT, handler);
    return () => {
      channel.unbind(AI_MODEL_FAVORITES_UPDATED_EVENT, handler);
      releaseChannel(name);
    };
  }, [queryClient]);
}
var sameFavorite = (a, b) => a.provider === b.provider && a.model === b.model;
function useAiModelFavorites() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: AI_MODEL_FAVORITES_QUERY_KEY,
    queryFn: async () => unwrapApi((await integrationsApi().get("/ai/model-favorites")).data),
    staleTime: 5 * 6e4
  });
  useAiModelFavoritesRealtime();
  const mutation = useMutation({
    mutationKey: MUTATION_KEY,
    mutationFn: async ({ provider, model, favorite }) => {
      const body = { provider, model };
      const response = favorite ? await integrationsApi().post("/ai/model-favorites", body) : await integrationsApi().delete("/ai/model-favorites", { data: body });
      return unwrapApi(response.data);
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: AI_MODEL_FAVORITES_QUERY_KEY });
      const previous = queryClient.getQueryData(AI_MODEL_FAVORITES_QUERY_KEY);
      const list = (previous?.favorites ?? []).filter((item) => !sameFavorite(item, input));
      const next = input.favorite ? [...list, { provider: input.provider, model: input.model }] : list;
      queryClient.setQueryData(AI_MODEL_FAVORITES_QUERY_KEY, { favorites: next });
    },
    onError: (error, input) => {
      toast.error(apiErrorMessage(error, input.favorite ? "N\xE3o foi poss\xEDvel favoritar o modelo" : "N\xE3o foi poss\xEDvel remover o modelo dos favoritos"));
    },
    // Várias estrelas seguidas: nem a resposta (só traz o estado daquele momento) nem um snapshot
    // antigo servem de verdade. Quando a última mutação em voo termina, o servidor decide: o que
    // falhou volta ao estado real e o que foi gravado continua, sem apagar o clique seguinte.
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: MUTATION_KEY }) === 1) void queryClient.invalidateQueries({ queryKey: AI_MODEL_FAVORITES_QUERY_KEY });
    }
  });
  const favorites = query.data?.favorites ?? EMPTY;
  const { mutate } = mutation;
  const isFavorite = useCallback((provider, model) => favorites.some((item) => item.provider === provider && item.model === model), [favorites]);
  return { favorites, isFavorite, setFavorite: mutate };
}

export {
  useAiModelFavoritesRealtime,
  useAiModelFavorites
};
