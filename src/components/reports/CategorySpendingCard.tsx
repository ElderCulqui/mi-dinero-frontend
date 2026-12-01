import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  dateRangePresets,
  presetRange,
  type DateRangePreset,
  type DateRangeValue,
} from "@/lib/dateRange";
import { formatCurrency, getApiErrorMessage } from "@/lib/utils";
import { reportService } from "@/services/reportService";
import type { Currency } from "@/types/currency";
import type { ExpensesByCategory } from "@/types/report";

const defaultRange = () => presetRange("last-7");

interface CategorySpendingCardProps {
  refreshKey?: number;
}

export default function CategorySpendingCard({
  refreshKey = 0,
}: CategorySpendingCardProps) {
  const [currency, setCurrency] = useState<Currency>("PEN");
  const [range, setRange] = useState<DateRangeValue>(defaultRange);
  const [appliedRange, setAppliedRange] = useState<DateRangeValue>(range);
  const [data, setData] = useState<ExpensesByCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const incompleteRange = !range.from || !range.to;

  const invalidRange = Boolean(
    !incompleteRange && range.from > range.to,
  );

  useEffect(() => {
    const timer = setTimeout(() => setAppliedRange(range), 300);

    return () => clearTimeout(timer);
  }, [range]);

  useEffect(() => {
    if (invalidRange || incompleteRange) return;

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await reportService.getExpensesByCategory({
          from: appliedRange.from,
          to: appliedRange.to,
          currency,
        });

        if (!cancelled) {
          setData(response);
        }
      } catch (loadError: unknown) {
        if (!cancelled) {
          const message = getApiErrorMessage(
            loadError,
            "No se pudieron cargar los gastos",
          );
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [appliedRange, currency, invalidRange, incompleteRange, reloadKey, refreshKey]);

  const categories = data?.categories ?? [];
  const total = data?.total ?? 0;

  const applyPreset = (preset: DateRangePreset) => {
    setRange(presetRange(preset));
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Gastos por categoría</CardTitle>
            <p className="text-sm text-muted-foreground">
              Por fecha de la transacción; el estado de cuenta agrupa por ciclo
              y suma cuotas.
            </p>
          </div>

          <Select
            value={currency}
            onValueChange={(value) => setCurrency((value ?? "PEN") as Currency)}
          >
            <SelectTrigger className="w-24" aria-label="Divisa">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PEN">PEN</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {dateRangePresets.map((preset) => (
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

          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="spending-from" className="text-xs">
                Desde
              </Label>
              <Input
                id="spending-from"
                type="date"
                className="w-36"
                value={range.from}
                max={range.to || undefined}
                onChange={(event) =>
                  setRange((current) => ({
                    ...current,
                    from: event.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="spending-to" className="text-xs">
                Hasta
              </Label>
              <Input
                id="spending-to"
                type="date"
                className="w-36"
                value={range.to}
                min={range.from || undefined}
                onChange={(event) =>
                  setRange((current) => ({
                    ...current,
                    to: event.target.value,
                  }))
                }
              />
            </div>
          </div>
        </div>

        {incompleteRange ? (
          <p className="text-xs text-muted-foreground">
            Selecciona ambas fechas para filtrar el rango.
          </p>
        ) : invalidRange ? (
          <p className="text-xs text-destructive">
            La fecha inicial no puede ser posterior a la final.
          </p>
        ) : null}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="space-y-2 py-10 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Reintentar
            </Button>
          </div>
        ) : categories.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Sin gastos en {currency} para este rango.
          </p>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
            <div className="space-y-2">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="total"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={1}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {categories.map((category) => (
                      <Cell key={category.name} fill={category.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(Number(value), currency)
                    }
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="text-center">
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(total, currency)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {data?.count ?? 0} movimientos
                </p>
              </div>
            </div>

            <div>
              <div className="divide-y">
                {categories.map((category) => (
                  <div
                    key={category.name}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <span className="truncate">{category.name}</span>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <span className="font-medium tabular-nums">
                        {formatCurrency(category.total, currency)}
                      </span>
                      <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
                        {total > 0
                          ? `${((category.total / total) * 100).toFixed(1)}%`
                          : "0%"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-2 flex items-center justify-between border-t pt-2 text-sm font-semibold">
                <span>Total</span>
                <span>{formatCurrency(total, currency)}</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
