import { configureFxPtax } from "../../../../fx-ptax/server.js";
import { publishAppEvent } from "../../../../../server/services.js";
import { iaModels } from "../../../models/index.js";
import { AI_BILLING_UPDATED_EVENT } from "../schemas.js";
/**
 * PTAX diária: a busca, a gravação e a rotina vivem na integração própria (`/fx-ptax`). Aqui o `/ia` liga os ganchos
 * dele — o modelo trocável por `configureIaServer({ models })` e o aviso `ai-billing-updated` às telas de custo.
 */
configureFxPtax({
    model: () => iaModels().FxRateDaily,
    onRatesUpdated: () => publishAppEvent(AI_BILLING_UPDATED_EVENT, { kind: "fx" }),
});
export { fetchPtaxPeriod, fillFxRates, loadFxRates, requestFxBackfill, runFxPtaxRoutine } from "../../../../fx-ptax/server.js";
