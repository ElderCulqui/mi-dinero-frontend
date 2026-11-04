import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { FormActions, FormInput, FormSelect } from "@/components/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { applyApiErrors, numberOrUndefined, toDateTimeLocal } from "@/lib/form";
import { formatCurrency } from "@/lib/utils";
import { accountService } from "@/services/accountService";
import { installmentPlanService } from "@/services/installmentPlanService";
import {
  payInstallmentSchema,
  type PayInstallmentFormData,
  type InstallmentPlan,
} from "@/types/installmentPlan";
import type { Account } from "@/types/account";

interface Props {
  plan: InstallmentPlan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function PayInstallmentDialog({
  plan,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [installmentId, setInstallmentId] = useState<number | null>(null);

  const unpaidInstallments = useMemo(
    () => (plan?.installments_ ?? []).filter((i) => i.status !== "pagado"),
    [plan],
  );

  const selectedInstallment = useMemo(
    () => unpaidInstallments.find((i) => i.id === installmentId) ?? null,
    [unpaidInstallments, installmentId],
  );

  const form = useForm<PayInstallmentFormData>({
    resolver: zodResolver(payInstallmentSchema),
    defaultValues: {
      accountId: undefined,
      amount: undefined,
      date: toDateTimeLocal(new Date()),
      description: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    const first = unpaidInstallments[0];
    setInstallmentId(first ? first.id : null);
    form.reset({
      accountId: undefined,
      amount: first
        ? Number((Number(first.amount) - Number(first.paidAmount)).toFixed(2))
        : undefined,
      date: toDateTimeLocal(new Date()),
      description: "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plan]);

  useEffect(() => {
    if (!selectedInstallment) return;
    const remaining = Number(
      (Number(selectedInstallment.amount) - Number(selectedInstallment.paidAmount)).toFixed(2),
    );
    form.setValue("amount", remaining, { shouldValidate: false });
  }, [selectedInstallment, form]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const load = async () => {
      setLoadingCatalogs(true);
      try {
        const accountList = await accountService.getAll();
        if (!cancelled) {
          setAccounts(
            accountList.filter(
              (account) =>
                account.type !== "tarjeta_credito" &&
                account.currency === plan?.currency,
            ),
          );
        }
      } catch {
        if (!cancelled) toast.error("No se pudieron cargar las cuentas");
      } finally {
        if (!cancelled) setLoadingCatalogs(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [open, plan]);

  const installmentOptions = useMemo(
    () =>
      unpaidInstallments.map((i) => ({
        value: i.id,
        label: `Cuota ${i.number} — ${formatCurrency(
          i.amount,
          plan?.currency ?? "PEN",
        )} (pendiente ${formatCurrency(
          Number(i.amount) - Number(i.paidAmount),
          plan?.currency ?? "PEN",
        )})`,
      })),
    [unpaidInstallments, plan],
  );

  const accountOptions = useMemo(
    () =>
      accounts.map((account) => ({
        value: Number(account.id),
        label: `${account.name} (${account.currency})`,
      })),
    [accounts],
  );

  const onSubmit = async (data: PayInstallmentFormData) => {
    if (!plan || installmentId === null) return;
    try {
      await installmentPlanService.pay(plan.id, installmentId, {
        ...data,
        date: data.date ? new Date(data.date).toISOString() : undefined,
      });
      toast.success("Cuota pagada exitosamente");
      onSuccess();
    } catch (error: unknown) {
      toast.error(applyApiErrors(error, form, "Error al pagar la cuota"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pagar cuota</DialogTitle>
          <DialogDescription>
            {plan ? `Plan: ${plan.description}` : ""}
          </DialogDescription>
        </DialogHeader>

        {unpaidInstallments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Este plan no tiene cuotas pendientes.
          </p>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Cuota a pagar</label>
              <Select
                items={installmentOptions}
                value={installmentId ?? null}
                onValueChange={(value) =>
                  setInstallmentId(value === null ? null : Number(value))
                }
                disabled={loadingCatalogs}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccione una cuota" />
                </SelectTrigger>
                <SelectContent>
                  {installmentOptions.map((opt) => (
                    <SelectItem key={String(opt.value)} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <FormSelect
              form={form}
              name="accountId"
              label="Cuenta de pago"
              placeholder="Selecciona una cuenta"
              options={accountOptions}
              disabled={loadingCatalogs}
            />

            <FormInput
              form={form}
              name="amount"
              label="Monto a pagar"
              type="number"
              min={0.01}
              step={0.01}
              transform={numberOrUndefined}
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
              submitLabel="Pagar cuota"
            />
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}