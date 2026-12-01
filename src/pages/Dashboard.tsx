import { useEffect, useState } from "react";
import { Plus, Wallet, CreditCard, TrendingUp, TrendingDown } from "lucide-react";
import { toast } from "sonner";

import AppLayout from "../components/layouts/AppLayout";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import ExchangeRateCard from "@/components/ExchangeRateCard";
import RecentTransacionts from "@/components/dashboard/RecentTransacionts";
import CategorySpendingCard from "@/components/reports/CategorySpendingCard";
import { formatCurrency, getApiErrorMessage } from "@/lib/utils";
import { accountService } from "@/services/accountService";
import { reportService } from "@/services/reportService";
import type { Account } from "@/types/account";
import type { MonthlySummary } from "@/types/report";

export default function Dashboard() {
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [summaryData, accountData] = await Promise.all([
          reportService.getMonthlySummary(),
          accountService.getAll(),
        ]);
        if (!cancelled) {
          setSummary(summaryData);
          setAccounts(accountData);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          toast.error(
            getApiErrorMessage(error, "Error al cargar el resumen del mes"),
          );
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const cardAccounts = accounts.filter(
    (account) => account.type === "tarjeta_credito",
  );
  const penCardDebt = cardAccounts
    .filter((account) => account.currency === "PEN")
    .reduce((total, account) => total + (account.debt ?? 0), 0);

  return (
    <AppLayout
      title="Dashboard"
      actions={
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Nueva Transacción
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Balance del mes
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary ? formatCurrency(summary.net, "PEN") : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Ingresos − gastos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ingresos
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary ? formatCurrency(summary.income, "PEN") : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Este mes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Gastos
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary ? formatCurrency(summary.expense, "PEN") : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Este mes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tarjetas
            </CardTitle>
            <CreditCard className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{cardAccounts.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Deuda S/ {penCardDebt.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <ExchangeRateCard />
      </div>

      <CategorySpendingCard />

      <Card>
        <CardHeader>
          <CardTitle>Resumen por moneda</CardTitle>
        </CardHeader>
        <CardContent>
          {summary && summary.byCurrency.length > 0 ? (
            <div className="space-y-3">
              {summary.byCurrency.map((item) => (
                <div
                  key={item.currency}
                  className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 text-sm last:border-0 last:pb-0"
                >
                  <span className="font-medium">{item.currency}</span>
                  <span className="text-green-600">
                    + {formatCurrency(item.income, item.currency)}
                  </span>
                  <span className="text-red-600">
                    − {formatCurrency(item.expense, item.currency)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Sin movimientos registrados este mes.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transacciones Recientes</CardTitle>
        </CardHeader>
        <CardContent>
          <RecentTransacionts />
        </CardContent>
      </Card>
    </AppLayout>
  );
}
