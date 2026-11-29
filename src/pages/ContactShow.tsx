import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Plus, UserRound } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import AppLayout from "@/components/layouts/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ContactSharesTable from "@/components/contacts/ContactSharesTable";
import ContactDebtsTable from "@/components/contacts/ContactDebtsTable";
import ContactPlansTable from "@/components/contacts/ContactPlansTable";
import ContactDebtForm from "@/components/contacts/ContactDebtForm";
import PayContactDebtDialog from "@/components/contacts/PayContactDebtDialog";
import CollectInstallmentDialog from "@/components/contacts/CollectInstallmentDialog";
import CollectShareDialog from "@/components/transactions/CollectShareDialog";
import { contactService } from "@/services/contactService";
import { contactDebtService } from "@/services/contactDebtService";
import { installmentPlanService } from "@/services/installmentPlanService";
import type { Contact } from "@/types/contact";
import type {
  ContactDebt,
  ContactDebtSummary,
} from "@/types/contactDebt";
import type {
  ContactPlan,
  ContactPlanCurrencyTotal,
  ContactPlanInstallment,
} from "@/types/installmentPlan";
import type { ContactDue } from "@/types/contactDue";
import type { Currency } from "@/types/currency";
import { currencyOptions } from "@/types/currency";
import { emptyPagination, type Pagination } from "@/types/pagination";
import type {
  ContactShare,
  ContactSharesSummary,
  ShareStatus,
} from "@/types/transactionShare";
import { formatCurrency, formatDate, getApiErrorMessage } from "@/lib/utils";

const emptySummary: ContactSharesSummary = { pending: [], collected: [] };
const emptyDebtSummary: ContactDebtSummary = {
  por_pagar: [],
  por_cobrar: [],
};

export default function ContactShow() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const contactId = Number(id);
  const hasValidId = Number.isFinite(contactId) && contactId > 0;

  const [contact, setContact] = useState<Contact | null>(null);
  const [summary, setSummary] = useState<ContactSharesSummary>(emptySummary);
  const [loadingContact, setLoadingContact] = useState(true);
  const [contactError, setContactError] = useState<string | null>(null);

  const [status, setStatus] = useState<ShareStatus>("pendiente");
  const [shares, setShares] = useState<ContactShare[]>([]);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loadingShares, setLoadingShares] = useState(true);
  const [sharesError, setSharesError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [collectTarget, setCollectTarget] = useState<{
    share: ContactShare;
    currency: Currency;
  } | null>(null);

  const [debts, setDebts] = useState<ContactDebt[]>([]);
  const [debtSummary, setDebtSummary] =
    useState<ContactDebtSummary>(emptyDebtSummary);
  const [debtDialogOpen, setDebtDialogOpen] = useState(false);
  const [payDebtTarget, setPayDebtTarget] = useState<ContactDebt | null>(null);

  const [plans, setPlans] = useState<ContactPlan[]>([]);
  const [planSummary, setPlanSummary] = useState<ContactPlanCurrencyTotal[]>([]);
  const [due, setDue] = useState<ContactDue | null>(null);
  const [collectPlanTarget, setCollectPlanTarget] = useState<{
    plan: ContactPlan;
    installment: ContactPlanInstallment;
  } | null>(null);

  useEffect(() => {
    if (!hasValidId) {
      setLoadingContact(false);
      return;
    }

    let cancelled = false;

    const loadContact = async () => {
      setLoadingContact(true);
      setContactError(null);

      try {
        const [
          contactData,
          summaryData,
          debtData,
          debtSummaryData,
          plansData,
          dueData,
        ] = await Promise.all([
          contactService.getById(contactId),
          contactService.getShareSummary(contactId),
          contactService.getDebts(contactId),
          contactService.getDebtSummary(contactId),
          installmentPlanService.getByContact(contactId),
          contactService.getDue(contactId),
        ]);

        if (cancelled) return;

        setContact(contactData);
        setSummary(summaryData);
        setDebts(debtData);
        setDebtSummary(debtSummaryData);
        setPlans(plansData.plans);
        setPlanSummary(plansData.summary);
        setDue(dueData.contact);
      } catch (error: unknown) {
        if (cancelled) return;

        setContactError(
          getApiErrorMessage(error, "Error al cargar el contacto"),
        );
      } finally {
        if (!cancelled) setLoadingContact(false);
      }
    };

    void loadContact();

    return () => {
      cancelled = true;
    };
  }, [contactId, hasValidId, reloadKey]);

  useEffect(() => {
    if (!hasValidId) return;

    let cancelled = false;

    const loadShares = async () => {
      setLoadingShares(true);
      setSharesError(null);

      try {
        const response = await contactService.getShares(contactId, {
          status,
          page,
          pageSize,
        });

        if (cancelled) return;

        setShares(response.data);
        setPagination(response.pagination);
      } catch (error: unknown) {
        if (cancelled) return;

        setShares([]);
        setSharesError(
          getApiErrorMessage(error, "Error al cargar los repartos"),
        );
      } finally {
        if (!cancelled) setLoadingShares(false);
      }
    };

    void loadShares();

    return () => {
      cancelled = true;
    };
  }, [contactId, hasValidId, status, page, pageSize, reloadKey]);

  const handleStatusChange = (value: ShareStatus) => {
    setStatus(value);
    setPage(1);
  };

  const handleCollect = (share: ContactShare) => {
    setCollectTarget({
      share,
      currency: share.transaction.account.currency,
    });
  };

  const handleCollectSuccess = () => {
    setCollectTarget(null);

    if (status === "pendiente" && shares.length === 1 && page > 1) {
      setPage((currentPage) => currentPage - 1);
    }

    setReloadKey((currentKey) => currentKey + 1);
  };

  const handleDebtSuccess = () => {
    setDebtDialogOpen(false);
    setReloadKey((currentKey) => currentKey + 1);
  };

  const handlePayDebtSuccess = () => {
    setPayDebtTarget(null);
    setReloadKey((currentKey) => currentKey + 1);
  };

  const handleCollectInstallmentSuccess = () => {
    setCollectPlanTarget(null);
    setReloadKey((currentKey) => currentKey + 1);
  };

  const handleDeleteDebt = async (debt: ContactDebt) => {
    try {
      await contactDebtService.remove(debt.id);
      toast.success("Deuda eliminada");
      setReloadKey((currentKey) => currentKey + 1);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Error al eliminar la deuda"),
      );
    }
  };

  if (loadingContact) {
    return (
      <AppLayout title="Detalle del contacto">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!contact || contactError) {
    return (
      <AppLayout title="Contacto no encontrado">
        <p className="text-sm text-muted-foreground">
          {contactError ?? "El contacto solicitado no existe o fue eliminado."}
        </p>
        <Button variant="outline" onClick={() => navigate("/contacts")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a contactos
        </Button>
      </AppLayout>
    );
  }

  const pendingCount = summary.pending.reduce(
    (total, item) => total + item.count,
    0,
  );
  const collectedCount = summary.collected.reduce(
    (total, item) => total + item.count,
    0,
  );

  return (
    <AppLayout
      title={contact.name}
      actions={
        <Button variant="outline" onClick={() => navigate("/contacts")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver
        </Button>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="h-5 w-5" />
            Información del contacto
          </CardTitle>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">Nombre</p>
            <p className="font-medium">{contact.name}</p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">Nota</p>
            <p className="font-medium">{contact.note || "Sin nota"}</p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">Creado</p>
            <p className="font-medium">
              {formatDate(contact.createdAt, "dd/MM/yyyy")}
            </p>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Pendientes por moneda</h2>
          <p className="text-sm text-muted-foreground">
            Importes que este contacto aún te debe, sin mezclar divisas.
          </p>
        </div>

        {summary.pending.length === 0 ? (
          <div className="rounded-lg border bg-muted/40 p-6 text-sm text-muted-foreground">
            Este contacto no tiene pendientes.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summary.pending.map((item) => (
              <Card key={item.currency}>
                <CardHeader>
                  <CardTitle>
                    {currencyOptions[item.currency].label} ({item.currency})
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <p className="text-2xl font-semibold">
                    {formatCurrency(item.amount, item.currency)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {item.count} reparto{item.count === 1 ? "" : "s"} pendiente
                    {item.count === 1 ? "" : "s"}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Repartos</h2>
          <p className="text-sm text-muted-foreground">
            Cada reparto muestra la transacción original de la que salió.
          </p>
        </div>

        <Tabs value={status} onValueChange={handleStatusChange}>
          <TabsList>
            <TabsTrigger value="pendiente">
              Pendientes ({pendingCount})
            </TabsTrigger>
            <TabsTrigger value="cobrado">
              Cobrados ({collectedCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <ContactSharesTable
          shares={shares}
          status={status}
          pagination={pagination}
          loading={loadingShares}
          error={sharesError}
          onRetry={() => setReloadKey((currentKey) => currentKey + 1)}
          onCollect={handleCollect}
          onPageChange={setPage}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize);
            setPage(1);
          }}
        />
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Deudas</h2>
            <p className="text-sm text-muted-foreground">
              Lo que debes y lo que te deben, aparte de los repartos.
            </p>
          </div>
          <Button onClick={() => setDebtDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva deuda
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Debo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {debtSummary.por_pagar.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Sin deudas pendientes.
                </p>
              ) : (
                debtSummary.por_pagar.map((item) => (
                  <div
                    key={item.currency}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-muted-foreground">
                      {item.count} registro{item.count === 1 ? "" : "s"}
                    </span>
                    <span className="font-medium">
                      {formatCurrency(item.amount, item.currency)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Me debe</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {due && due.totals.length > 0 ? (
                due.totals.map((item) => (
                  <div
                    key={item.currency}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-muted-foreground">Este mes</span>
                    <span className="font-medium">
                      {formatCurrency(item.amount, item.currency)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  Sin deudas por cobrar.
                </p>
              )}

              {due ? (
                <div className="space-y-1 border-t pt-2 text-xs text-muted-foreground">
                  {(
                    [
                      ["plans", "Cuotas del mes"],
                      ["shares", "Repartos"],
                      ["debts", "Deudas"],
                    ] as const
                  ).map(([key, label]) => {
                    const items = due.breakdown[key];
                    if (items.length === 0) return null;
                    return (
                      <p key={key}>
                        {label}:{" "}
                        {items.map((item, index) => (
                          <span key={item.currency}>
                            {index > 0 ? " · " : ""}
                            {formatCurrency(item.amount, item.currency)}
                          </span>
                        ))}
                      </p>
                    );
                  })}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <ContactDebtsTable
          debts={debts}
          onPay={setPayDebtTarget}
          onDelete={handleDeleteDebt}
        />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Planes en cuotas</h2>
          <p className="text-sm text-muted-foreground">
            Cuotas de planes que esta persona te reembolsa. Pagar la tarjeta no
            baja este pendiente.
          </p>
        </div>

        {planSummary.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {planSummary.map((item) => (
              <Card key={item.currency}>
                <CardHeader>
                  <CardTitle>
                    {formatCurrency(item.amount, item.currency)}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {item.count} plan{item.count === 1 ? "" : "es"} con pendiente
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}

        <ContactPlansTable
          plans={plans}
          onCollect={(plan, installment) =>
            setCollectPlanTarget({ plan, installment })
          }
        />
      </section>

      <Dialog open={debtDialogOpen} onOpenChange={setDebtDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nueva deuda</DialogTitle>
            <DialogDescription>
              Registra lo que debes o lo que te deben.
            </DialogDescription>
          </DialogHeader>
          <ContactDebtForm
            contactId={contactId}
            onSuccess={handleDebtSuccess}
            onCancel={() => setDebtDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <PayContactDebtDialog
        debt={payDebtTarget}
        open={!!payDebtTarget}
        onOpenChange={(open) => {
          if (!open) setPayDebtTarget(null);
        }}
        onSuccess={handlePayDebtSuccess}
      />

      <CollectShareDialog
        share={collectTarget?.share ?? null}
        currency={collectTarget?.currency ?? "PEN"}
        open={!!collectTarget}
        onOpenChange={(open) => {
          if (!open) setCollectTarget(null);
        }}
        onSuccess={handleCollectSuccess}
      />

      <CollectInstallmentDialog
        plan={collectPlanTarget?.plan ?? null}
        installment={collectPlanTarget?.installment ?? null}
        open={!!collectPlanTarget}
        onOpenChange={(open) => {
          if (!open) setCollectPlanTarget(null);
        }}
        onSuccess={handleCollectInstallmentSuccess}
      />
    </AppLayout>
  );
}
