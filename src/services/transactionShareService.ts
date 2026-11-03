import api from "@/services/api";
import { fromMinor, fromMinorOrNull, toMinor } from "@/lib/money";
import type {
  TransactionShare,
  CollectShareFormData,
} from "@/types/transactionShare";

export interface SplitShareInput {
    contactId: number;
    amount: number;
}

const normalize = (share: TransactionShare): TransactionShare => ({
    ...share,
    amount: fromMinor(share.amount) ?? 0,
    settlementAmount: fromMinorOrNull(share.settlementAmount),
    reimbursementTxn: share.reimbursementTxn
        ? {
            ...share.reimbursementTxn,
            amount: fromMinor(share.reimbursementTxn.amount) ?? 0,
            amountBase: fromMinor(share.reimbursementTxn.amountBase) ?? 0,
        }
        : undefined,
});

export const transactionShareService = {
    getByTransaction: async (transactionId: number): Promise<TransactionShare[]> => {
        const { data } = await api.get(`/transactions/${transactionId}/shares`);
        return (data as TransactionShare[]).map(normalize);
    },
    split : async (
        transactionId: number,
        shares: SplitShareInput[]
    ): Promise<TransactionShare[]> => {
        const { data } = await api.post(`/transactions/${transactionId}/shares`, {
            shares: shares.map((share) => ({
                contactId: share.contactId,
                amount: toMinor(share.amount),
            })),
        })
        return (data as TransactionShare[]).map(normalize);
    },
    collect: async (
        shareId: number,
        collectData: CollectShareFormData,
    ): Promise<TransactionShare> => {
        const { data } = await api.patch(
            `/transaction-shares/${shareId}/cobrar`,
            {
                ...collectData,
                settlementAmount: toMinor(collectData.settlementAmount),
            },
        );
        return normalize(data);
    }
}
