import { configureFxPtax } from "../../../../fx-ptax/server"
import { publishAppEvent } from "../../../../../server/services"
import { iaModels } from "../../../models"
import { AI_BILLING_UPDATED_EVENT } from "../schemas"

/**
 * PTAX diária: a busca, a gravação e a rotina vivem na integração própria (`/fx-ptax`). Aqui o `/ia` liga os ganchos
 * dele — o modelo trocável por `configureIaServer({ models })` e o aviso `ai-billing-updated` às telas de custo.
 */
configureFxPtax({
    model: () => iaModels().FxRateDaily,
    onRatesUpdated: () => publishAppEvent(AI_BILLING_UPDATED_EVENT, { kind: "fx" }),
})

export { fetchPtaxPeriod, fillFxRates, loadFxRates, requestFxBackfill, runFxPtaxRoutine } from "../../../../fx-ptax/server"
