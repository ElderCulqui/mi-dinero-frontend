import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import AppLayout from "../components/layouts/AppLayout";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import ExchangeRateCard from "@/components/ExchangeRateCard";
import RecentTransacionts from "@/components/dashboard/RecentTransacionts";
import CategorySpendingCard from "@/components/reports/CategorySpendingCard";
import TransactionForm from "@/components/transactions/TransactionForm";
import { formatCurrency, getApiErrorMessage } from "@/lib/utils";
import { reportService } from "@/services/reportService";
import type { MonthlySummary } from "@/types/report";

export default function Dashboard() {
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await reportService.getMonthlySummary();

        if (!cancelled) {
          setSummary(data);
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
  }, [reloadKey]);

  const handleSuccess = () => {
    setDialogOpen(false);
    setRefreshKey((key) => key + 1);
    setReloadKey((key) => key + 1);
  };

  return (
    <AppLayout
      title="Dashboard"
      actions={
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Nueva Transacción
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <ExchangeRateCard />
      </div>

      <CategorySpendingCard refreshKey={refreshKey} />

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
          <RecentTransacionts refreshKey={refreshKey} />
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nueva transacción</DialogTitle>
            <DialogDescription>
              Completa el formulario para crear una transacción
            </DialogDescription>
          </DialogHeader>
          <TransactionForm
            onSuccess={handleSuccess}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
