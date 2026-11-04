import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Wallet, CreditCard, Banknote } from "lucide-react";

import {
  accountSchema,
  type AccountFormData,
  type Account,
} from "../../types/account";
import { accountService } from "../../services/accountService";

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { FieldDescription, Field, FieldLabel, FieldError } from "../ui/field";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import type { Card } from "@/types/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { currencyOptions, type Currency } from "@/types/currency";
import { formatCurrency } from "@/lib/utils";
import { numberOrUndefined, toDateInput, toDateInputFromDateOnly } from "@/lib/form";
import axios from "axios";

interface AccountFormProps {
  account?: Account;
  creditCards?: Card[];
  onSuccess?: () => void;
  onCancel?: () => void;
}

const accountTypes = [
  { value: "efectivo", label: "Efectivo", icon: Banknote },
  { value: "cuenta_bancaria", label: "Cuenta bancaria", icon: Wallet },
  { value: "tarjeta_credito", label: "Tarjeta Crédito", icon: CreditCard },
];

const currencies = Object.values(currencyOptions) as Array<{
  code: Currency;
  symbol: string;
  label: string;
}>;

export default function AccountForm({
  account,
  creditCards,
  onSuccess,
  onCancel,
}: AccountFormProps) {
  const isEditing = !!account;

  const form = useForm<AccountFormData>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: account?.name || "",
      type: account?.type || "efectivo",
      openingBalance: account?.openingBalance ?? 0,
      openingBalanceDate: account?.openingBalanceDate
        ? toDateInputFromDateOnly(account.openingBalanceDate)
        : toDateInput(new Date()),
      creditLimit: account?.creditLimit || 0,
      currency: account?.currency || "PEN",
      creditCardId: account?.creditCardId ?? null,
      isActive: account?.isActive ?? true,
      isDefault: account?.isDefault ?? false,
    },
  });

  const creditCardOptions = (creditCards ?? []).map((creditCard) => ({
    value: String(creditCard.id),
    label: `${creditCard.brand} (${creditCard.name})`,
  }));

  const accountType = useWatch({ control: form.control, name: "type" });
  const isCreditCard = accountType === "tarjeta_credito";
  const accountCurrency = account?.currency ?? "PEN";

  const onSubmit = async (data: AccountFormData) => {
    try {
      if (isEditing) {
        await accountService.update(account.id, data);
        toast.success("Cuenta actualizada exitosamente");
      } else {
        await accountService.create(data);
        toast.success("Cuenta creada exitosamente");
      }
      onSuccess?.();
    } catch (error: unknown) {
      const apiErrors = axios.isAxiosError(error)
        ? error.response?.data?.errors
        : undefined;

      if (Array.isArray(apiErrors)) {
        for (const apiError of apiErrors) {
          const field = apiError.path as keyof AccountFormData;
          if (field in form.getValues()) {
            form.setError(field, {
              type: "server",
              message: apiError.msg,
            });
          } else {
            form.setError("root", {
              type: "server",
              message: apiError.msg,
            });
          }
        }
      }
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <Field orientation="horizontal">
        <FieldLabel>Tipo de Cuenta</FieldLabel>
        <Controller
          control={form.control}
          name="type"
          render={({ field }) => (
            <Tabs
              className="w-full"
              value={field.value}
              onValueChange={(value) => {
                field.onChange(value);

                if (value !== "tarjeta_credito") {
                  form.setValue("creditCardId", null, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });

                  form.setValue("creditLimit", undefined, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }
              }}
            >
              <TabsList className="grid w-full grid-cols-3">
                {accountTypes.map((type) => {
                  const Icon = type.icon;
                  return (
                    <TabsTrigger key={type.value} value={type.value}>
                      <Icon className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">{type.label}</span>
                      <span className="sm:hidden">
                        {type.label.split(" ")[0]}
                      </span>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          )}
        />
      </Field>

      <Field orientation="horizontal">
        <FieldLabel>Nombre de la Cuenta</FieldLabel>
        <Input
          type="text"
          placeholder="Mi cuenta de ahorros"
          required
          {...form.register("name")}
        />
        <FieldError errors={[form.formState.errors.name]} />
      </Field>

      <Field>
        <FieldLabel>Moneda de la tarjeta</FieldLabel>
        <Controller
          control={form.control}
          name="currency"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={(value) => field.onChange(value)}
            >
              <SelectTrigger className="w-full" aria-invalid={!!form.formState.errors.currency}>
                <SelectValue placeholder="Selecciona una moneda" />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((currency) => (
                  <SelectItem key={currency.code} value={currency.code}>
                    {currency.label} ({currency.symbol})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <FieldError errors={[form.formState.errors.currency]} />
      </Field>

      <Field orientation="horizontal">
        <FieldLabel>{isCreditCard ? "Deuda inicial" : "Saldo inicial"}</FieldLabel>
        <Input
          type="number"
          placeholder="0.00"
          step={0.01}
          {...form.register("openingBalance", {
            setValueAs: numberOrUndefined,
          })}
        />
        <FieldError errors={[form.formState.errors.openingBalance]} />
        <FieldDescription>
          {isCreditCard
            ? "Deuda al inicio de la fecha indicada (importe positivo). No es la deuda actual."
            : "Saldo de la cuenta al inicio de la fecha indicada. No es el saldo actual."}
        </FieldDescription>
      </Field>

      <Field orientation="horizontal">
        <FieldLabel>Fecha del saldo inicial</FieldLabel>
        <Input type="date" required {...form.register("openingBalanceDate")} />
        <FieldError errors={[form.formState.errors.openingBalanceDate]} />
        <FieldDescription>
          Solo cuentan los movimientos registrados desde el inicio de este día.
        </FieldDescription>
      </Field>

      {isCreditCard && (
        <>
          <Field>
            <FieldLabel>Tarjeta de crédito</FieldLabel>
            <Controller
              control={form.control}
              name="creditCardId"
              render={({ field }) => (
                <Select
                  items={creditCardOptions}
                  value={field.value === null ? null : String(field.value)}
                  onValueChange={(value) => {
                    field.onChange(value ? Number(value) : null);
                  }}
                >
                  <SelectTrigger
                    className="w-full"
                    aria-invalid={!!form.formState.errors.creditCardId}
                  >
                    <SelectValue>
                      {(value) =>
                        creditCardOptions.find(
                          (option) => option.value === String(value),
                        )?.label ?? "Selecciona una tarjeta"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {creditCardOptions?.map((creditCard) => (
                      <SelectItem
                        key={creditCard.value}
                        value={creditCard.value}
                      >
                        {creditCard.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[form.formState.errors.creditCardId]} />
          </Field>
          <Field orientation="horizontal">
            <FieldLabel>Límite de Crédito</FieldLabel>
            <Input
              type="number"
              placeholder="5000"
              min={0}
              step={0.01}
              required
              {...form.register("creditLimit", {
                setValueAs: numberOrUndefined,
              })}
            />
            <FieldError errors={[form.formState.errors.creditLimit]} />
            <FieldDescription>
              Define el límite de crédito para esta cuenta. Solo aplica para
              tarjetas de crédito.
            </FieldDescription>
          </Field>
        </>
      )}

      {isEditing && account && (
        <div className="space-y-2 rounded-lg border bg-muted/40 p-4 text-sm">
          <div className="font-medium">Saldo actual calculado</div>
          {isCreditCard ? (
            <>
              <div className="flex justify-between">
                <span>Deuda actual</span>
                <span>{formatCurrency(account.debt ?? 0, accountCurrency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Crédito disponible</span>
                <span>
                  {account.availableCredit === null ||
                  account.availableCredit === undefined
                    ? "Sin límite"
                    : formatCurrency(account.availableCredit, accountCurrency)}
                </span>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <span>Saldo actual</span>
              <span>{formatCurrency(account.currentBalance, accountCurrency)}</span>
            </div>
          )}
          <p className="text-muted-foreground">
            Si cambias el saldo inicial o su fecha, el saldo actual se
            recalcula y los movimientos anteriores a esa fecha dejan de contar.
          </p>
        </div>
      )}

      {form.formState.errors ? (
        <Field orientation="horizontal">
          <FieldError errors={Object.values(form.formState.errors)} />
        </Field>
      ) : null}

      <Field orientation="horizontal" className="justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {isEditing ? "Actualizar Cuenta" : "Crear Cuenta"}
        </Button>
      </Field>
    </form>
  );
}
