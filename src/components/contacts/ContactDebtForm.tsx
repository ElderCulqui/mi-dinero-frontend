import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormActions, FormInput, FormSelect } from "@/components/form";
import { applyApiErrors, numberOrUndefined, toDateInput } from "@/lib/form";
import { contactService } from "@/services/contactService";
import {
    contactDebtSchema,
    type ContactDebtFormData,
} from "@/types/contactDebt";

interface Props {
    contactId: number;
    onSuccess: () => void;
    onCancel: () => void;
}

const directionOptions = [
    { value: "por_pagar", label: "Debo (yo pago)" },
    { value: "por_cobrar", label: "Me debe (yo cobro)" },
];

const currencyOptions = [
    { value: "PEN", label: "Soles (PEN)" },
    { value: "USD", label: "Dólares (USD)" },
];

export default function ContactDebtForm({
    contactId,
    onSuccess,
    onCancel,
}: Props) {
    const form = useForm<ContactDebtFormData>({
        resolver: zodResolver(contactDebtSchema),
        defaultValues: {
            direction: "por_pagar",
            description: "",
            amount: undefined,
            currency: "PEN",
            date: toDateInput(new Date()),
            dueDate: "",
        },
    });

    const onSubmit = async (data: ContactDebtFormData) => {
        try {
            await contactService.createDebt(contactId, {
                ...data,
                dueDate: data.dueDate || undefined,
            });
            toast.success("Deuda registrada");
            onSuccess();
        } catch (error: unknown) {
            toast.error(
                applyApiErrors(error, form, "Error al registrar la deuda"),
            );
        }
    };

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormSelect
                form={form}
                name="direction"
                label="Tipo"
                options={directionOptions}
            />

            <FormInput
                form={form}
                name="description"
                label="Descripción"
                type="text"
                placeholder="Ej. Deuda pendiente"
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
                <FormSelect
                    form={form}
                    name="currency"
                    label="Moneda"
                    options={currencyOptions}
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                    form={form}
                    name="date"
                    label="Fecha"
                    type="date"
                />
                <FormInput
                    form={form}
                    name="dueDate"
                    label="Vencimiento (opcional)"
                    type="date"
                />
            </div>

            <FormActions
                onCancel={onCancel}
                isSubmitting={form.formState.isSubmitting}
                submitLabel="Guardar deuda"
            />
        </form>
    );
}
