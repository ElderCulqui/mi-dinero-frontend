import { endOfMonth, format, startOfMonth, subDays, subMonths } from "date-fns";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { emptyTransactionFilters } from "@/lib/transactionFilters";
import type { Account } from "@/types/account";
import type { Category } from "@/types/category";
import type { TransactionFilterValue } from "@/types/transaction";

const ALL = "all";

const presets = [
  { id: "current-month", label: "Este mes" },
  { id: "previous-month", label: "Mes anterior" },
  { id: "last-30", label: "Últimos 30 días" },
] as const;

type PresetId = (typeof presets)[number]["id"];

const toDateInput = (date: Date) => format(date, "yyyy-MM-dd");

const presetRange = (preset: PresetId) => {
  const today = new Date();

  if (preset === "previous-month") {
    const previousMonth = subMonths(today, 1);

    return {
      from: toDateInput(startOfMonth(previousMonth)),
      to: toDateInput(endOfMonth(previousMonth)),
    };
  }

  if (preset === "last-30") {
    return {
      from: toDateInput(subDays(today, 29)),
      to: toDateInput(today),
    };
  }

  return {
    from: toDateInput(startOfMonth(today)),
    to: toDateInput(endOfMonth(today)),
  };
};

interface TransactionFiltersProps {
  value: TransactionFilterValue;
  accounts: Account[];
  categories: Category[];
  onChange: (value: TransactionFilterValue) => void;
}

export default function TransactionFilters({
  value,
  accounts,
  categories,
  onChange,
}: TransactionFiltersProps) {
  const visibleCategories =
    value.type === "all"
      ? categories
      : categories.filter((category) => category.type === value.type);

  const invalidRange = Boolean(
    value.from && value.to && value.from > value.to,
  );

  const handleTypeChange = (type: string | null) => {
    const nextType = (type ?? ALL) as TransactionFilterValue["type"];
    const selectedCategory = categories.find(
      (category) => String(category.id) === value.categoryId,
    );
    const categoryId =
      nextType !== "all" &&
      selectedCategory &&
      selectedCategory.type !== nextType
        ? ALL
        : value.categoryId;

    onChange({ ...value, type: nextType, categoryId });
  };

  const applyPreset = (preset: PresetId) => {
    onChange({ ...value, ...presetRange(preset) });
  };

  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div className="space-y-1">
          <Label htmlFor="transaction-filter-account">Cuenta</Label>
          <Select
            value={value.accountId}
            onValueChange={(accountId) =>
              onChange({ ...value, accountId: accountId ?? ALL })
            }
          >
            <SelectTrigger id="transaction-filter-account" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas las cuentas</SelectItem>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={String(account.id)}>
                  {account.name}
                  {account.currency ? ` (${account.currency})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="transaction-filter-category">Categoría</Label>
          <Select
            value={value.categoryId}
            onValueChange={(categoryId) =>
              onChange({ ...value, categoryId: categoryId ?? ALL })
            }
          >
            <SelectTrigger id="transaction-filter-category" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas las categorías</SelectItem>
              {visibleCategories.map((category) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="transaction-filter-type">Tipo</Label>
          <Select value={value.type} onValueChange={handleTypeChange}>
            <SelectTrigger id="transaction-filter-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos los tipos</SelectItem>
              <SelectItem value="ingreso">Ingreso</SelectItem>
              <SelectItem value="egreso">Egreso</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="transaction-filter-from">Desde</Label>
          <Input
            id="transaction-filter-from"
            type="date"
            value={value.from}
            max={value.to || undefined}
            onChange={(event) => onChange({ ...value, from: event.target.value })}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="transaction-filter-to">Hasta</Label>
          <Input
            id="transaction-filter-to"
            type="date"
            value={value.to}
            min={value.from || undefined}
            onChange={(event) => onChange({ ...value, to: event.target.value })}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              variant="outline"
              size="xs"
              onClick={() => applyPreset(preset.id)}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange({ ...emptyTransactionFilters })}
        >
          Limpiar filtros
        </Button>
      </div>

      {invalidRange ? (
        <p className="mt-2 text-xs text-destructive">
          La fecha inicial no puede ser posterior a la final.
        </p>
      ) : null}
    </div>
  );
}
