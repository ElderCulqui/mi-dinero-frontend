import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormActions, FormInput, FormSelect } from "@/components/form";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { applyApiErrors, numberOrUndefined } from "@/lib/form";
import { accountService } from "@/services/accountService";
import { categoryService } from "@/services/categoryService";
import { recurringExpenseService } from "@/services/recurringExpenseService";
import {
    recurringExpenseSchema,
    type RecurringExpense,
    type RecurringExpenseFormData,
} from "@/types/recurringExpense";
import type { Account } from "@/types/account";
import type { Category } from "@/types/category";

interface Props {
    recurring?: RecurringExpense;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function RecurringExpenseForm({
    recurring,
    onSuccess,
    onCancel,
}: Props) {
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    const form = useForm<RecurringExpenseFormData>({
        resolver: zodResolver(recurringExpenseSchema),
        defaultValues: {
            name: recurring?.name ?? "",
            accountId: recurring?.accountId,
            categoryId: recurring?.categoryId ?? null,
            amount: recurring?.amount,
            dayOfMonth: recurring?.dayOfMonth ?? 1,
            isActive: recurring?.isActive ?? true,
        },
    });

    const accountId = useWatch({ control: form.control, name: "accountId" });
    const selectedAccount = accounts.find((a) => Number(a.id) === accountId);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            try {
                const [accountList, categoryList] = await Promise.all([
                    accountService.getAll(),
                    categoryService.getAll(),
                ]);
                if (!cancelled) {
                    setAccounts(accountList);
                    setCategories(
                        categoryList.filter((c) => c.type === "egreso"),
                    );
                }
            } catch {
                if (!cancelled) {
                    toast.error("No se pudieron cargar cuentas y categorías");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        void load();
        return () => {
            cancelled = true;
        };
    }, []);

    const accountOptions = useMemo(
        () =>
            accounts.map((account) => ({
                value: Number(account.id),
                label: `${account.name} (${account.currency})`,
            })),
        [accounts],
    );

    const categoryOptions = useMemo(
        () =>
            categories.map((category) => ({
                value: Number(category.id),
                label: category.name,
            })),
        [categories],
    );

    const onSubmit = async (data: RecurringExpenseFormData) => {
        try {
            if (recurring) {
                await recurringExpenseService.update(recurring.id, data);
                toast.success("Recurrente actualizado");
            } else {
                await recurringExpenseService.create(data);
                toast.success("Recurrente creado");
            }
            onSuccess();
        } catch (error: unknown) {
            toast.error(
                applyApiErrors(
                    error,
                    form,
                    "Error al guardar el gasto recurrente",
                ),
            );
        }
    };

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormInput
                form={form}
                name="name"
                label="Nombre"
                type="text"
                placeholder="Ej. Prime"
            />

            <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                    form={form}
                    name="amount"
                    label="Monto"
                    type="number"
                    min={0.01}
                    step={0.01}
                    placeholder="0.00"
                    transform={numberOrUndefined}
                />
                <FormInput
                    form={form}
                    name="dayOfMonth"
                    label="Día del mes"
                    type="number"
                    min={1}
                    max={28}
                    step={1}
                    transform={numberOrUndefined}
                />
            </div>

            <FormSelect
                form={form}
                name="accountId"
                label="Cuenta de cobro"
                placeholder="Selecciona una cuenta"
                options={accountOptions}
                disabled={loading}
            />

            {selectedAccount ? (
                <FieldDescription>
                    Se registrará en {selectedAccount.name} (
                    {selectedAccount.currency}).
                </FieldDescription>
            ) : null}

            <FormSelect
                form={form}
                name="categoryId"
                label="Categoría"
                placeholder="Sin categoría"
                options={categoryOptions}
                nullable
                disabled={loading}
            />

            <Field orientation="horizontal" className="items-start gap-3">
                <input
                    id="recurring-active"
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-input"
                    {...form.register("isActive")}
                />
                <div className="space-y-1">
                    <FieldLabel htmlFor="recurring-active">Activo</FieldLabel>
                    <FieldDescription>
                        Si está activo, se registra automáticamente a partir del
                        día indicado.
                    </FieldDescription>
                </div>
            </Field>

            <FormActions
                onCancel={onCancel}
                isSubmitting={form.formState.isSubmitting}
                submitLabel={recurring ? "Guardar cambios" : "Crear recurrente"}
            />
        </form>
    );
}
