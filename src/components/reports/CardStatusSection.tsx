import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatCurrency,
  formatDateOnly,
  getApiErrorMessage,
} from "@/lib/utils";
import { reportService } from "@/services/reportService";
import type { CardStatusResponse } from "@/types/report";

export default function CardStatusSection() {
  const [data, setData] = useState<CardStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setData(await reportService.getCardStatus());
    } catch (loadError: unknown) {
      const message = getApiErrorMessage(
        loadError,
        "No se pudo cargar el estado de la tarjeta",
      );
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="space-y-2 py-8 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Reintentar
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.cards.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tarjeta de crédito</CardTitle>
        <p className="text-sm text-muted-foreground">
          Saldo actual y próximo estado. No depende del mes seleccionado.
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        {data.cards.map((card) => (
          <div key={card.id} className="space-y-3">
            <h3 className="text-sm font-semibold">{card.name}</h3>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">Saldo actual</p>
                {card.balances.length > 0 ? (
                  card.balances.map((balance) => (
                    <p key={balance.currency} className="font-medium">
                      {formatCurrency(balance.debt, balance.currency)}
                    </p>
                  ))
                ) : (
                  <p className="font-medium">—</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">
                  Próximo estado
                </p>
                {card.nextCycle ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Cierra {formatDateOnly(card.nextCycle.periodEnd)} · vence{" "}
                      {formatDateOnly(card.nextCycle.dueDate)}
                    </p>
                    <p className="font-medium">
                      {formatCurrency(card.nextCycle.computedPen, "PEN")}
                      {card.nextCycle.computedUsd > 0
                        ? ` + ${formatCurrency(card.nextCycle.computedUsd, "USD")}`
                        : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Compras{" "}
                      {formatCurrency(card.nextCycle.purchasesPen, "PEN")}
                      {card.nextCycle.purchasesUsd > 0
                        ? ` + ${formatCurrency(card.nextCycle.purchasesUsd, "USD")}`
                        : ""}
                      {" · "}Cuotas{" "}
                      {formatCurrency(card.nextCycle.installmentsPen, "PEN")}
                      {card.nextCycle.installmentsUsd > 0
                        ? ` + ${formatCurrency(card.nextCycle.installmentsUsd, "USD")}`
                        : ""}
                    </p>
                    {card.nextCycle.statementRegisteredAt ? (
                      <p className="text-xs text-muted-foreground">
                        Facturado{" "}
                        {card.nextCycle.bankAmount !== null
                          ? formatCurrency(card.nextCycle.bankAmount, "PEN")
                          : "—"}
                        {card.nextCycle.bankAmountUsd !== null
                          ? ` + ${formatCurrency(card.nextCycle.bankAmountUsd, "USD")}`
                          : ""}
                        {" · "}Pagado{" "}
                        {card.nextCycle.paidAmount !== null
                          ? formatCurrency(card.nextCycle.paidAmount, "PEN")
                          : "—"}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="font-medium">Sin ciclo abierto</p>
                )}
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Disponible</p>
                {card.balances.filter(
                  (balance) => balance.availableCredit !== null,
                ).length > 0 ? (
                  card.balances
                    .filter((balance) => balance.availableCredit !== null)
                    .map((balance) => (
                      <p key={balance.currency} className="font-medium">
                        {formatCurrency(
                          balance.availableCredit ?? 0,
                          balance.currency,
                        )}
                      </p>
                    ))
                ) : (
                  <p className="font-medium">—</p>
                )}
              </div>
            </div>
          </div>
        ))}

        <p className="text-xs text-muted-foreground">
          El saldo actual es la deuda completa (incluye cuotas futuras); el
          próximo estado es lo que se facturará en el corte y crece hasta esa
          fecha.
        </p>
      </CardContent>
    </Card>
  );
}
