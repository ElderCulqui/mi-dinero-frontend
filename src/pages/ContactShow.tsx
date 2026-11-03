import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, UserRound } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import AppLayout from "@/components/layouts/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ContactSharesTable from "@/components/contacts/ContactSharesTable";
import CollectShareDialog from "@/components/transactions/CollectShareDialog";
import { contactService } from "@/services/contactService";
import type { Contact } from "@/types/contact";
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
        const [contactData, summaryData] = await Promise.all([
          contactService.getById(contactId),
          contactService.getShareSummary(contactId),
        ]);

        if (cancelled) return;

        setContact(contactData);
        setSummary(summaryData);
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

      <CollectShareDialog
        share={collectTarget?.share ?? null}
        currency={collectTarget?.currency ?? "PEN"}
        open={!!collectTarget}
        onOpenChange={(open) => {
          if (!open) setCollectTarget(null);
        }}
        onSuccess={handleCollectSuccess}
      />
    </AppLayout>
  );
}
