import api from "@/services/api";
import { fromMinorOrNull, toMinorOrNull } from "@/lib/money";
import type { 
    BillingCycle,
    BillingCycleFormData,
} from "@/types/billingCycle";

const cardsPath = "/credit-cards";
const cyclesPath = "/billing-cycles";

const normalize = (cycle: BillingCycle): BillingCycle => ({
    ...cycle,
    bankAmount: fromMinorOrNull(cycle.bankAmount),
});

const toPayload = (cycleData: BillingCycleFormData) => ({
    ...cycleData,
    bankAmount: toMinorOrNull(cycleData.bankAmount),
});

export const billingCycleService = {
    getByCardId: async (cardId: string): Promise<BillingCycle[]> => {
        const { data } = await api.get(
            `${cardsPath}/${cardId}/billing-cycles`
        ); 
        return (data as BillingCycle[]).map(normalize);
    },

    create: async (
        cardId: string,
        cycleData: BillingCycleFormData,
    ) : Promise<BillingCycle> => {
        const { data } = await api.post(
            `${cardsPath}/${cardId}/billing-cycles`,
            toPayload(cycleData),
        );
        return normalize(data);
    },

    update : async (
        cycleId: number,
        cycleData: BillingCycleFormData,
    ) : Promise<BillingCycle> => {
        const { data } = await api.put(
            `${cyclesPath}/${cycleId}`,
            toPayload(cycleData),
        )
        return normalize(data);
    },

    delete : async (cycleId : number) : Promise<void> => {
        await api.delete(`${cyclesPath}/${cycleId}`);
    },
}
