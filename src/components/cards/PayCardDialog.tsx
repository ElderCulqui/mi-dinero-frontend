import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Loader2, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toDateTimeLocal } from "@/lib/form";
import {
  isInStatementWindow,
  resolveStatementTarget,
} from "@/lib/statementTarget";
import {
  cn,
  formatCurrency,
  formatDateOnly,
  getApiErrorMessage,
} from "@/lib/utils";
import { cardPaymentService } from "@/services/cardPaymentService";
import type { Account } from "@/types/account";
import type { BillingCycle } from "@/types/billingCycle";
import type { Card as CardData } from "@/types/card";
import type { Currency } from "@/types/currency";
import type { PendingInstallment } from "@/types/cardPayment";

interface Props {
  card: CardData;
  accounts: Account[];
  cycles: BillingCycle[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const amountValue = (value: number) => value.toFixed(2);

export default function PayCardDialog({
  card,
  accounts,
  cycles,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const cardCurrencies = useMemo(
    () =>
      Array.from(
        new Set(
          accounts
            .filter((account) => account.creditCardId === Number(card.id))
            .map((account) => account.currency)
            .filter((value): value is Currency => Boolean(value)),
        ),
      ),
    [accounts, card.id],
  );

  const [currency, setCurrency] = useState<Currency>("PEN");
  const [installments, setInstallments] = useState<PendingInstallment[]>([]);
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [accountId, setAccountId] = useState<string | null>(null);
  const [extra, setExtra] = useState("0");
  const [date, setDate] = useState(toDateTimeLocal(new Date()));
  const [description, setDescription] = useState("");
  const [markStatementPaid, setMarkStatementPaid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const sourceAccounts = useMemo(
    () =>
      accounts.filter(
        (account) =>
          account.creditCardId !== Number(card.id) &&
          account.type !== "tarjeta_credito" &&
          account.currency === currency,
      ),
    [accounts, card.id, currency],
  );

  const currencyInstallments = useMemo(
    () =>
      installments
        .filter((installment) => installment.currency === currency)
        .sort(
          (a, b) =>
            new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime() ||
            a.number - b.number,
        ),
    [installments, currency],
  );

  const statementTarget = useMemo(
    () => resolveStatementTarget(cycles, currency),
    [cycles, currency],
  );

  const statementAmount = statementTarget?.statementAmount ?? null;

  const statementInstallments = useMemo(
    () =>
      statementTarget
        ? currencyInstallments.filter((installment) =>
            isInStatementWindow(statementTarget, installment.dueDate),
          )
        : [],
    [currencyInstallments, statementTarget],
  );

  const upcomingInstallments = useMemo(() => {
    const horizon = new Date();
    horizon.setDate(horizon.getDate() + 15);

    return currencyInstallments.filter(
      (installment) =>
        !statementInstallments.some((item) => item.id === installment.id) &&
        new Date(installment.dueDate).getTime() <= horizon.getTime(),
    );
  }, [currencyInstallments, statementInstallments]);

  const visibleInstallments = useMemo(() => {
    if (!statementTarget || showAll) return currencyInstallments;

    const ids = new Set(
      [...statementInstallments, ...upcomingInstallments].map(
        (installment) => installment.id,
      ),
    );

    return currencyInstallments.filter((installment) => ids.has(installment.id));
  }, [
    currencyInstallments,
    statementTarget,
    showAll,
    statementInstallments,
    upcomingInstallments,
  ]);

  const statementTotal = statementInstallments.reduce(
    (sum, installment) => sum + installment.remaining,
    0,
  );

  const hiddenCount = currencyInstallments.length - visibleInstallments.length;

  const allocatedTotal = useMemo(
    () =>
      Object.values(selected).reduce(
        (sum, value) => sum + (Number(value) || 0),
        0,
      ),
    [selected],
  );

  const total = allocatedTotal + (Number(extra) || 0);

  useEffect(() => {
    if (!open) return;

    const defaultCurrency = (cardCurrencies[0] ?? card.bankCurrency ?? "PEN") as Currency;

    setCurrency(defaultCurrency);
    setSelected({});
    setExtra("0");
    setDate(toDateTimeLocal(new Date()));
    setDescription("");
    setMarkStatementPaid(false);
    setShowAll(false);
    setLoading(true);

    cardPaymentService
      .getPendingInstallments(Number(card.id))
      .then((data) => setInstallments(data))
      .catch((error: unknown) => {
        toast.error(
          getApiErrorMessage(error, "No se pudieron cargar las cuotas"),
        );
      })
      .finally(() => setLoading(false));
  }, [open, card.id, card.bankCurrency, cardCurrencies]);

  useEffect(() => {
    setAccountId(sourceAccounts[0]?.id ?? null);
  }, [sourceAccounts]);

  useEffect(() => {
    setSelected({});
    setMarkStatementPaid(false);
    setShowAll(false);
  }, [currency]);

  const toggleInstallment = (installment: PendingInstallment) => {
    setSelected((current) => {
      const next = { ...current };
      if (next[installment.id] !== undefined) {
        delete next[installment.id];
      } else {
        next[installment.id] = amountValue(installment.remaining);
      }
      return next;
    });
  };

  const updateAmount = (installmentId: number, value: string) => {
    setSelected((current) => ({ ...current, [installmentId]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!accountId) {
      toast.error("Selecciona la cuenta desde la que pagas");
      return;
    }

    const allocations = Object.entries(selected).map(([id, value]) => ({
      installmentId: Number(id),
      amount: Number(value),
    }));

    for (const allocation of allocations) {
      const installment = installments.find(
        (item) => item.id === allocation.installmentId,
      );
      if (!installment) continue;
      if (!Number.isFinite(allocation.amount) || allocation.amount <= 0) {
        toast.error(`Revisa el monto de la cuota ${installment.number}`);
        return;
      }
      if (allocation.amount > installment.remaining) {
        toast.error(
          `La cuota ${installment.number} supera lo pendiente (${formatCurrency(
            installment.remaining,
            currency,
          )})`,
        );
        return;
      }
    }

    const paymentTotal = allocations.reduce(
      (sum, allocation) => sum + allocation.amount,
      0,
    ) + (Number(extra) || 0);

    if (paymentTotal <= 0) {
      toast.error("El pago debe ser mayor a 0");
      return;
    }

    try {
      setSubmitting(true);
      await cardPaymentService.create(Number(card.id), {
        accountId: Number(accountId),
        currency,
        date,
        extra: Number(extra) || 0,
        description: description.trim() || undefined,
        billingCycleId: markStatementPaid ? statementTarget?.cycle.id : null,
        markStatementPaid,
        allocations,
      });
      toast.success(
        `Pago registrado por ${formatCurrency(paymentTotal, currency)}`,
      );
      onSuccess();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "No se pudo registrar el pago"));
    } finally {
      setSubmitting(false);
    }
  };

  const canMarkStatement =
    Boolean(statementTarget?.isRegistered) &&
    statementAmount !== null &&
    (statementTarget?.remaining ?? 0) > 0 &&
    total >= statementAmount;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Pagar tarjeta
          </DialogTitle>
          <DialogDescription>
            Registra el pago desde tu cuenta y marca las cuotas que cubre. La
            deuda baja por la transferencia; las cuotas solo se marcan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Divisa</label>
              <Select
                value={currency}
                onValueChange={(value) => setCurrency(value as Currency)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(cardCurrencies.length ? cardCurrencies : ["PEN"]).map(
                    (option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Cuenta de origen</label>
              <Select
                value={accountId ?? ""}
                onValueChange={(value) => setAccountId(value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona" />
                </SelectTrigger>
                <SelectContent>
                  {sourceAccounts.map((account) => (
                    <SelectItem key={account.id} value={String(account.id)}>
                      {account.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Fecha</label>
              <Input
                type="datetime-local"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-medium">
                  {statementTarget
                    ? statementTarget.isRegistered
                      ? `Cuotas del estado (${currency})`
                      : `Cuotas del próximo estado (${currency})`
                    : `Cuotas pendientes (${currency})`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {loading
                    ? "Cargando…"
                    : statementTarget
                      ? `Vence ${formatDateOnly(statementTarget.windowEnd)}${
                          statementTarget.windowStart
                            ? ` · desde ${formatDateOnly(statementTarget.windowStart)}`
                            : ""
                        } · ${statementInstallments.length} cuotas · ${formatCurrency(statementTotal, currency)}`
                      : `${currencyInstallments.length} pendientes`}
                </p>
                {!loading && statementTarget && hiddenCount > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {hiddenCount} fuera del estado
                  </p>
                ) : null}
              </div>

              {!loading &&
              statementTarget &&
              currencyInstallments.length > 0 &&
              (showAll || hiddenCount > 0) ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setShowAll((value) => !value)}
                >
                  {showAll
                    ? "Ver solo el estado"
                    : `Ver todas (${currencyInstallments.length})`}
                </Button>
              ) : null}
            </div>

            <div className="max-h-64 overflow-y-auto rounded-lg border">
              {!loading && currencyInstallments.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  No hay cuotas pendientes en {currency}.
                </p>
              ) : null}

              {!loading &&
              currencyInstallments.length > 0 &&
              visibleInstallments.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  No hay cuotas dentro del estado actual. Usa «Ver todas» para
                  ver las {currencyInstallments.length} pendientes.
                </p>
              ) : null}

              {visibleInstallments.map((installment) => {
                const isSelected = selected[installment.id] !== undefined;
                const inStatement = statementTarget
                  ? isInStatementWindow(statementTarget, installment.dueDate)
                  : false;

                return (
                  <div
                    key={installment.id}
                    className={cn(
                      "flex items-center gap-3 border-b border-l-2 px-3 py-2 last:border-b-0",
                      inStatement
                        ? "border-l-primary bg-primary/5"
                        : "border-l-transparent",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={isSelected}
                      onChange={() => toggleInstallment(installment)}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-sm font-medium">
                          {installment.planDescription} · cuota{" "}
                          {installment.number}/{installment.planInstallments}
                        </p>
                        {inStatement ? (
                          <Badge
                            variant="secondary"
                            className="shrink-0 text-[10px]"
                          >
                            {statementTarget?.isRegistered
                              ? "Estado actual"
                              : "Próximo estado"}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Vence {formatDateOnly(installment.dueDate)} · pendiente{" "}
                        {formatCurrency(installment.remaining, currency)}
                        {installment.status === "parcial" ? " (parcial)" : ""}
                      </p>
                    </div>

                    <Input
                      type="number"
                      min={0.01}
                      step={0.01}
                      max={installment.remaining}
                      className="h-8 w-28 text-right"
                      disabled={!isSelected}
                      value={isSelected ? selected[installment.id] : ""}
                      onChange={(event) =>
                        updateAmount(installment.id, event.target.value)
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-medium">
                Monto a cuenta (opcional)
              </label>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={extra}
                onChange={(event) => setExtra(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Para consumos o intereses que no son cuotas.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Descripción</label>
              <Input
                type="text"
                placeholder="Pago de tarjeta"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={255}
              />
            </div>
          </div>

          <div className="rounded-lg border bg-muted/40 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cuotas</span>
              <span>{formatCurrency(allocatedTotal, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">A cuenta</span>
              <span>{formatCurrency(Number(extra) || 0, currency)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t pt-1 font-medium">
              <span>Total del pago</span>
              <span>{formatCurrency(total, currency)}</span>
            </div>
          </div>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-primary"
              checked={markStatementPaid}
              disabled={!canMarkStatement}
              onChange={(event) => setMarkStatementPaid(event.target.checked)}
            />
            <span>
              Marcar el estado de cuenta como pagado
              {statementTarget?.isRegistered ? (
                <span className="block text-xs text-muted-foreground">
                  Vence {formatDateOnly(statementTarget.cycle.dueDate)} ·{" "}
                  {statementAmount !== null
                    ? formatCurrency(statementAmount, currency)
                    : "sin monto"}
                  {statementTarget.remaining !== null &&
                  statementTarget.remaining <= 0
                    ? " · ya está pagado"
                    : !canMarkStatement
                      ? " · el total del pago todavía no lo cubre"
                      : ""}
                </span>
              ) : (
                <span className="block text-xs text-muted-foreground">
                  No hay un estado de cuenta registrado en {currency}.
                </span>
              )}
            </span>
          </label>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting || total <= 0}>
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Pagar {formatCurrency(total, currency)}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
