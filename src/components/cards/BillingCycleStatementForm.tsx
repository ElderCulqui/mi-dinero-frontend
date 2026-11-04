import { zodResolver } from "@hookform/resolvers/zod";
import { FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormActions, FormInput, FormSelect } from "@/components/form";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { applyApiErrors, numberOrUndefined, toDateTimeLocal } from "@/lib/form";
import { billingCycleService } from "@/services/billingCycleService";
import {
    billingCycleStatementSchema,
    type BillingCycle,
    type BillingCycleStatementFormData,
} from "@/types/billingCycle";

type Props = {
    cycle: BillingCycle;
    onSuccess?: () => void;
    onCancel?: () => void;
};

const statusOptions = [
    { value: "abierto", label: "Abierto" },
    { value: "cerrado", label: "Cerrado" },
    { value: "pagado", label: "Pagado" },
];

export default function BillingCycleStatementForm({
    cycle,
    onSuccess,
    onCancel,
}: Props) {
    const form = useForm<BillingCycleStatementFormData>({
        resolver: zodResolver(billingCycleStatementSchema),
        defaultValues: {
            bankAmount: cycle.bankAmount ?? undefined,
            bankAmountUsd: cycle.bankAmountUsd ?? undefined,
            minimumPayment: cycle.minimumPayment ?? undefined,
            minimumPaymentUsd: cycle.minimumPaymentUsd ?? undefined,
            totalBalance: cycle.totalBalance ?? undefined,
            totalBalanceUsd: cycle.totalBalanceUsd ?? undefined,
            lineUsed: cycle.lineUsed ?? undefined,
            paidAmount: cycle.paidAmount ?? undefined,
            paidAmountUsd: cycle.paidAmountUsd ?? undefined,
            paidDate: cycle.paidDate
                ? toDateTimeLocal(new Date(cycle.paidDate))
                : "",
            status: cycle.statementRegisteredAt ? cycle.status : "cerrado",
            updateAccountBalance: true,
        },
    });

    const onSubmit = async (data: BillingCycleStatementFormData) => {
        try {
            await billingCycleService.updateStatement(cycle.id, {
                ...data,
                paidDate: data.paidDate
                    ? new Date(data.paidDate).toISOString()
                    : undefined,
            });
            toast.success("Estado de cuenta registrado");
            onSuccess?.();
        } catch (error: unknown) {
            toast.error(
                applyApiErrors(
                    error,
                    form,
                    "Error al registrar el estado de cuenta",
                ),
            );
        }
    };

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
                <FileText className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                    Periodo {new Date(cycle.periodStart).toLocaleDateString("es-PE")} —{" "}
                    {new Date(cycle.periodEnd).toLocaleDateString("es-PE")}. Vence el{" "}
                    {new Date(cycle.dueDate).toLocaleDateString("es-PE")}.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                    form={form}
                    name="bankAmount"
                    label="Monto facturado S/"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="bankAmountUsd"
                    label="Monto facturado US$"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="minimumPayment"
                    label="Pago mínimo S/"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="minimumPaymentUsd"
                    label="Pago mínimo US$"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="totalBalance"
                    label="Saldo total S/"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="totalBalanceUsd"
                    label="Saldo total US$"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="lineUsed"
                    label="Línea utilizada S/"
                    description="La que reporta el banco; se usa para el crédito disponible."
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormSelect
                    form={form}
                    name="status"
                    label="Estado"
                    options={statusOptions}
                />
                <FormInput
                    form={form}
                    name="paidAmount"
                    label="Pagado S/"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="paidAmountUsd"
                    label="Pagado US$"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="paidDate"
                    label="Fecha de pago"
                    type="datetime-local"
                />
            </div>

            <Field orientation="horizontal" className="items-start gap-3">
                <input
                    id="update-account-balance"
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-input"
                    {...form.register("updateAccountBalance")}
                />
                <div className="space-y-1">
                    <FieldLabel htmlFor="update-account-balance">
                        Actualizar saldo de la tarjeta con el saldo total
                    </FieldLabel>
                    <FieldDescription>
                        Usa el saldo total como deuda de apertura desde el cierre
                        del ciclo. Déjalo marcado si quieres que la deuda
                        coincida con el banco.
                    </FieldDescription>
                </div>
            </Field>

            <FormActions
                onCancel={onCancel}
                isSubmitting={form.formState.isSubmitting}
                submitLabel="Guardar estado de cuenta"
            />
        </form>
    );
}
