import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormActions, FormInput, FormSelect } from "@/components/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { applyApiErrors, toDateTimeLocal } from "@/lib/form";
import { formatCurrency } from "@/lib/utils";
import { accountService } from "@/services/accountService";
import { contactDebtService } from "@/services/contactDebtService";
import {
  payContactDebtSchema,
  type ContactDebt,
  type PayContactDebtFormData,
} from "@/types/contactDebt";
import type { Account } from "@/types/account";

interface Props {
  debt: ContactDebt | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function PayContactDebtDialog({
  debt,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const form = useForm<PayContactDebtFormData>({
    resolver: zodResolver(payContactDebtSchema),
    defaultValues: {
      accountId: undefined,
      date: toDateTimeLocal(new Date()),
      description: "",
    },
  });

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const list = await accountService.getAll();
        if (!cancelled) {
          setAccounts(list.filter((a) => a.currency === debt?.currency));
        }
      } catch {
        if (!cancelled) toast.error("No se pudieron cargar las cuentas");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [open, debt?.currency]);

  useEffect(() => {
    if (!open) return;
    form.reset({
      accountId: undefined,
      date: toDateTimeLocal(new Date()),
      description: "",
    });
  }, [open, debt, form]);

  const accountOptions = useMemo(
    () =>
      accounts.map((account) => ({
        value: Number(account.id),
        label: `${account.name} (${account.currency})`,
      })),
    [accounts],
  );

  const onSubmit = async (data: PayContactDebtFormData) => {
    if (!debt) return;
    try {
      await contactDebtService.pay(debt.id, data);
      toast.success("Deuda pagada");
      onSuccess();
    } catch (error: unknown) {
      toast.error(applyApiErrors(error, form, "Error al pagar la deuda"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pagar deuda</DialogTitle>
          <DialogDescription>
            {debt
              ? `${debt.description} — ${formatCurrency(
                  debt.amount,
                  debt.currency,
                )}`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormSelect
            form={form}
            name="accountId"
            label="Cuenta"
            placeholder="Selecciona una cuenta"
            options={accountOptions}
            disabled={loading}
          />

          <FormInput
            form={form}
            name="date"
            label="Fecha"
            type="datetime-local"
          />

          <FormInput
            form={form}
            name="description"
            label="Descripción"
            type="text"
            placeholder="Opcional"
          />

          <FormActions
            onCancel={() => onOpenChange(false)}
            isSubmitting={form.formState.isSubmitting}
            submitLabel="Pagar deuda"
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
