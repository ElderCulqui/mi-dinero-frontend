import type { BillingCycle } from "@/types/billingCycle";
import type { Currency } from "@/types/currency";

const dateOnly = (value: string | null | undefined) =>
  value ? value.slice(0, 10) : null;

const statementAmountOf = (cycle: BillingCycle, currency: Currency) =>
  currency === "USD" ? cycle.bankAmountUsd : cycle.bankAmount;

const paidAmountOf = (cycle: BillingCycle, currency: Currency) =>
  currency === "USD" ? cycle.paidAmountUsd : cycle.paidAmount;

export interface StatementTarget {
  cycle: BillingCycle;
  previousCycle: BillingCycle | null;
  windowStart: string | null;
  windowEnd: string;
  statementAmount: number | null;
  remaining: number | null;
  isRegistered: boolean;
}

export function resolveStatementTarget(
  cycles: BillingCycle[],
  currency: Currency,
): StatementTarget | null {
  const ordered = cycles
    .filter((cycle) => !cycle.deletedAt)
    .sort((a, b) =>
      (dateOnly(a.dueDate) ?? "").localeCompare(dateOnly(b.dueDate) ?? ""),
    );

  if (ordered.length === 0) return null;

  const registered = ordered.filter((cycle) => cycle.statementRegisteredAt);

  const pending = registered.find((cycle) => {
    const amount = statementAmountOf(cycle, currency);
    if (amount === null) return false;
    return amount - (paidAmountOf(cycle, currency) ?? 0) > 0;
  });

  const open = ordered.find((cycle) => cycle.status === "abierto");
  const cycle = pending ?? open ?? registered[registered.length - 1];

  if (!cycle) return null;

  const index = ordered.findIndex((item) => item.id === cycle.id);
  const previousCycle = index > 0 ? ordered[index - 1] : null;
  const statementAmount = statementAmountOf(cycle, currency);
  const paid = paidAmountOf(cycle, currency) ?? 0;

  return {
    cycle,
    previousCycle,
    windowStart: dateOnly(previousCycle?.dueDate),
    windowEnd: dateOnly(cycle.dueDate) ?? "",
    statementAmount,
    remaining:
      statementAmount === null ? null : Math.max(statementAmount - paid, 0),
    isRegistered: Boolean(cycle.statementRegisteredAt),
  };
}

export function isInStatementWindow(
  target: StatementTarget,
  dueDate: string,
): boolean {
  const due = dateOnly(dueDate);
  if (!due) return false;
  if (target.windowStart && due <= target.windowStart) return false;
  return due <= target.windowEnd;
}
