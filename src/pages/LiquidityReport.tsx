import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import AppLayout from "@/components/layouts/AppLayout";
import CardStatusSection from "@/components/reports/CardStatusSection";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDateOnly, getApiErrorMessage } from "@/lib/utils";
import { accountService } from "@/services/accountService";
import { liquidityService } from "@/services/liquidityService";
import type { Account } from "@/types/account";
import type { Currency } from "@/types/currency";
import type { CurrencyTotal, LiquidityReport } from "@/types/liquidity";

const currentMonth = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
};

function Totals({ totals }: { totals: CurrencyTotal[] }) {
  if (totals.length === 0) {
    return <p className="text-xl font-semibold">—</p>;
  }

  return (
    <div className="space-y-1">
      {totals.map((item) => (
        <p key={item.currency} className="text-lg font-semibold">
          {formatCurrency(item.amount, item.currency)}
        </p>
      ))}
    </div>
  );
}

export default function LiquidityReport() {
  const [month, setMonth] = useState(currentMonth);
  const [report, setReport] = useState<LiquidityReport | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [incomeDescription, setIncomeDescription] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeCurrency, setIncomeCurrency] = useState<Currency>("PEN");
  const [savingIncome, setSavingIncome] = useState(false);

  const load = useCallback(
    async (targetMonth: string) => {
      try {
        setLoading(true);
        setError(null);
        const [reportData, accountData] = await Promise.all([
          liquidityService.getReport(targetMonth),
          accountService.getAll(),
        ]);
        setReport(reportData);
        setAccounts(accountData.filter((account) => account.type !== "tarjeta_credito"));
      } catch (loadError: unknown) {
        setError(
          getApiErrorMessage(loadError, "No se pudo cargar el reporte"),
        );
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void load(month);
  }, [month, load]);

  const handleToggleAccount = async (account: Account) => {
    try {
      await liquidityService.setAccountLiquidity(
        Number(account.id),
        account.includeInLiquidity === false,
      );
      await load(month);
    } catch (toggleError: unknown) {
      toast.error(
        getApiErrorMessage(toggleError, "No se pudo actualizar la cuenta"),
      );
    }
  };

  const handleAddIncome = async (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(incomeAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Ingresa un importe mayor a 0");
      return;
    }

    try {
      setSavingIncome(true);
      await liquidityService.createIncome({
        month,
        currency: incomeCurrency,
        amount,
        description: incomeDescription.trim() || undefined,
      });
      setIncomeDescription("");
      setIncomeAmount("");
      toast.success("Ingreso agregado");
      await load(month);
    } catch (saveError: unknown) {
      toast.error(getApiErrorMessage(saveError, "No se pudo guardar el ingreso"));
    } finally {
      setSavingIncome(false);
    }
  };

  const handleDeleteIncome = async (id: number) => {
    try {
      await liquidityService.deleteIncome(id);
      toast.success("Ingreso eliminado");
      await load(month);
    } catch (deleteError: unknown) {
      toast.error(
        getApiErrorMessage(deleteError, "No se pudo eliminar el ingreso"),
      );
    }
  };

  const gap = report?.net.gapPen ?? null;
  const surplus = report?.net.surplusPen ?? null;
  const pendingToCover = useMemo(() => (gap === null ? null : Math.max(gap, 0)), [gap]);

  return (
    <AppLayout
      title="Reporte de liquidez"
      actions={
        <div className="flex items-center gap-2">
          <Input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value || currentMonth())}
            className="w-40"
          />
          <Button variant="outline" onClick={() => load(month)}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Actualizar
          </Button>
        </div>
      }
    >
      <CardStatusSection />

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="space-y-3 py-6 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={() => load(month)}>
              Reintentar
            </Button>
          </CardContent>
        </Card>
      ) : report ? (
        <>
          {report.warnings.length > 0 ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <ul className="list-disc pl-4">
                {report.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">
                  Pagos del mes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Totals totals={report.payments.totals} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">
                  Cobros esperados
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Totals totals={report.collections.totals} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">
                  Disponible en cuentas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Totals totals={report.available.totals} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">
                  Ingreso del mes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Totals totals={report.income.totals} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Resultado</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  Neto pagos − cobros
                </p>
                <p className="font-medium">
                  {report.net.totalPen === null
                    ? "—"
                    : formatCurrency(report.net.totalPen, "PEN")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(report.net.pen, "PEN")} ·{" "}
                  {formatCurrency(report.net.usd, "USD")}
                  {report.rate ? ` · TC ${report.rate}` : ""}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Disponible</p>
                <p className="font-medium">
                  {report.net.availableTotalPen === null
                    ? "—"
                    : formatCurrency(report.net.availableTotalPen, "PEN")}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  A cubrir con el sueldo
                </p>
                <p className="font-medium">
                  {pendingToCover === null
                    ? "—"
                    : formatCurrency(pendingToCover, "PEN")}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Sobrante</p>
                <p
                  className={
                    surplus !== null && surplus < 0
                      ? "font-medium text-destructive"
                      : "font-medium"
                  }
                >
                  {surplus === null ? "—" : formatCurrency(surplus, "PEN")}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pagos</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Concepto</TableHead>
                    <TableHead>Vence</TableHead>
                    <TableHead className="text-right">Importe</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.payments.card ? (
                    <>
                      <TableRow>
                        <TableCell>Tarjeta · estado de cuenta</TableCell>
                        <TableCell>
                          {formatDateOnly(report.payments.card.dueDate)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(report.payments.card.pen, "PEN")}
                        </TableCell>
                      </TableRow>
                      {report.payments.card.usd > 0 ? (
                        <TableRow>
                          <TableCell>Tarjeta · estado en dólares</TableCell>
                          <TableCell>
                            {formatDateOnly(report.payments.card.dueDate)}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(report.payments.card.usd, "USD")}
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </>
                  ) : null}

                  {report.payments.loans.map((loan) => (
                    <TableRow key={`${loan.name}-${loan.dueDate}`}>
                      <TableCell>{loan.name}</TableCell>
                      <TableCell>{formatDateOnly(loan.dueDate)}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(loan.amount, loan.currency)}
                      </TableCell>
                    </TableRow>
                  ))}

                  {report.payments.recurring.map((item) => (
                    <TableRow key={`recurring-${item.name}`}>
                      <TableCell>{item.name} (recurrente)</TableCell>
                      <TableCell>—</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(item.amount, item.currency)}
                      </TableCell>
                    </TableRow>
                  ))}

                  {!report.payments.card &&
                  report.payments.loans.length === 0 &&
                  report.payments.recurring.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-muted-foreground">
                        Sin pagos programados en el mes.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cobros por contacto</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Contacto</TableHead>
                    <TableHead className="text-right">PEN</TableHead>
                    <TableHead className="text-right">USD</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.collections.contacts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-muted-foreground">
                        Nadie te debe este mes.
                      </TableCell>
                    </TableRow>
                  ) : (
                    report.collections.contacts.map((contact) => {
                      const pen =
                        contact.totals.find((item) => item.currency === "PEN")
                          ?.amount ?? 0;
                      const usd =
                        contact.totals.find((item) => item.currency === "USD")
                          ?.amount ?? 0;
                      return (
                        <TableRow key={contact.contactId}>
                          <TableCell>{contact.name}</TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(pen, "PEN")}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(usd, "USD")}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Cuentas disponibles</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {accounts.map((account) => (
                  <label
                    key={account.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-primary"
                        checked={account.includeInLiquidity !== false}
                        onChange={() => handleToggleAccount(account)}
                      />
                      {account.name}
                    </span>
                    <span className="text-muted-foreground">
                      {formatCurrency(
                        account.currentBalance,
                        account.currency ?? "PEN",
                      )}
                    </span>
                  </label>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ingresos del mes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleAddIncome} className="space-y-2">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      type="text"
                      placeholder="Descripción (sueldo, extra)"
                      value={incomeDescription}
                      onChange={(event) =>
                        setIncomeDescription(event.target.value)
                      }
                      maxLength={255}
                    />
                    <Input
                      type="number"
                      min={0.01}
                      step={0.01}
                      placeholder="Importe"
                      value={incomeAmount}
                      onChange={(event) => setIncomeAmount(event.target.value)}
                      className="sm:w-32"
                    />
                    <Select
                      value={incomeCurrency}
                      onValueChange={(value) =>
                        setIncomeCurrency(value as Currency)
                      }
                    >
                      <SelectTrigger className="sm:w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PEN">PEN</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="submit" disabled={savingIncome}>
                      {savingIncome ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </form>

                {report.income.items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Sin ingresos registrados para el mes.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {report.income.items.map((income) => (
                      <div
                        key={income.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span>
                          {income.description ?? "Ingreso"}
                          <span className="ml-2 text-muted-foreground">
                            {formatCurrency(income.amount, income.currency)}
                          </span>
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteIncome(income.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}
