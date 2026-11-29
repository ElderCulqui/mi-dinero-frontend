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
import { FieldDescription } from "@/components/ui/field";
import { applyApiErrors, numberOrUndefined, toDateTimeLocal } from "@/lib/form";
import { formatCurrency } from "@/lib/utils";
import { accountService } from "@/services/accountService";
import { installmentPlanService } from "@/services/installmentPlanService";
import {
  collectInstallmentSchema,
  type CollectInstallmentFormData,
  type ContactPlan,
  type ContactPlanInstallment,
} from "@/types/installmentPlan";
import type { Account } from "@/types/account";

interface Props {
  plan: ContactPlan | null;
  installment: ContactPlanInstallment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function CollectInstallmentDialog({
  plan,
  installment,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const [accounts, setAccounts] = useState<Account[]>([]);

  const form = useForm<CollectInstallmentFormData>({
    resolver: zodResolver(collectInstallmentSchema),
    defaultValues: {
      accountId: undefined,
      amount: undefined,
      date: toDateTimeLocal(new Date()),
      description: "",
    },
  });

  useEffect(() => {
    if (!open || !plan) return;

    let cancelled = false;

    accountService
      .getAll()
      .then((data) => {
        if (cancelled) return;
        setAccounts(
          data.filter(
            (account) =>
              account.type !== "tarjeta_credito" &&
              account.currency === plan.currency,
          ),
        );
      })
      .catch(() => {
        if (!cancelled) toast.error("No se pudieron cargar las cuentas");
      });

    form.reset({
      accountId: undefined,
      amount: installment ? installment.contactPending : undefined,
      date: toDateTimeLocal(new Date()),
      description: "",
    });

    return () => {
      cancelled = true;
    };
  }, [open, plan, installment, form]);

  const accountOptions = useMemo(
    () =>
      accounts.map((account) => ({
        value: Number(account.id),
        label: `${account.name} (${account.currency})`,
      })),
    [accounts],
  );

  const onSubmit = async (data: CollectInstallmentFormData) => {
    if (!plan || !installment) return;

    try {
      await installmentPlanService.collect(plan.id, installment.id, data);
      toast.success("Cobro registrado");
      onSuccess();
    } catch (error: unknown) {
      toast.error(applyApiErrors(error, form, "No se pudo registrar el cobro"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cobrar cuota al contacto</DialogTitle>
          <DialogDescription>
            {plan && installment
              ? `${plan.description} · cuota ${installment.number}/${plan.installments.length}`
              : ""}
          </DialogDescription>
        </DialogHeader>

        {plan && installment ? (
          <div className="space-y-4">
            <FieldDescription>
              Pendiente del contacto:{" "}
              {formatCurrency(installment.contactPending, plan.currency)}
            </FieldDescription>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormSelect
                form={form}
                name="accountId"
                label="Cuenta donde recibes"
                placeholder="Selecciona una cuenta"
                options={accountOptions}
              />

              <FormInput
                form={form}
                name="amount"
                label="Monto recibido"
                type="number"
                min={0.01}
                step={0.01}
                max={installment.contactPending}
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
                submitLabel="Cobrar"
                isSubmitting={form.formState.isSubmitting}
              />
            </form>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
