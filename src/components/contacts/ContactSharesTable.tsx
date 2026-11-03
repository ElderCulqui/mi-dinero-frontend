import { HandCoins } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DataTable, { type DataTableColumn } from "@/components/ui/data-table";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Pagination } from "@/types/pagination";
import type { ContactShare, ShareStatus } from "@/types/transactionShare";

interface ContactSharesTableProps {
  shares: ContactShare[];
  status: ShareStatus;
  pagination: Pagination;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onCollect: (share: ContactShare) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const statusConfig: Record<ShareStatus, { label: string; className: string }> = {
  pendiente: {
    label: "Pendiente",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  },
  cobrado: {
    label: "Cobrado",
    className:
      "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  },
};

export default function ContactSharesTable({
  shares,
  status,
  pagination,
  loading = false,
  error = null,
  onRetry,
  onCollect,
  onPageChange,
  onPageSizeChange,
}: ContactSharesTableProps) {
  const columns: DataTableColumn<ContactShare>[] = [
    {
      header: "Fecha",
      cell: (share) => (
        <span className="whitespace-nowrap">
          {formatDate(share.transaction.date, "dd/MM/yyyy")}
        </span>
      ),
    },
    {
      header: "Descripción",
      cell: (share) =>
        share.transaction.description ? (
          <span
            className="block max-w-56 truncate"
            title={share.transaction.description}
          >
            {share.transaction.description}
          </span>
        ) : (
          <span className="text-muted-foreground">Sin descripción</span>
        ),
    },
    {
      header: "Cuenta",
      cell: (share) => (
        <div>
          <div className="font-medium">{share.transaction.account.name}</div>
          <div className="text-xs text-muted-foreground">
            {share.transaction.account.currency}
          </div>
        </div>
      ),
    },
    {
      header: "Monto",
      align: "right",
      cell: (share) => (
        <span className="font-medium whitespace-nowrap">
          {formatCurrency(share.amount, share.transaction.account.currency)}
        </span>
      ),
    },
    {
      header: "Estado",
      cell: (share) => (
        <Badge className={statusConfig[share.status].className}>
          {statusConfig[share.status].label}
        </Badge>
      ),
    },
    {
      header: "Cobro",
      cell: (share) => {
        if (share.status !== "cobrado" || !share.paidDate) {
          return <span className="text-muted-foreground">—</span>;
        }

        const settled =
          share.settlementAmount !== null && share.settlementCurrency
            ? formatCurrency(share.settlementAmount, share.settlementCurrency)
            : null;

        return (
          <div>
            <div className="whitespace-nowrap">
              {formatDate(share.paidDate, "dd/MM/yyyy")}
            </div>
            {settled ? (
              <div className="text-xs text-muted-foreground">{settled}</div>
            ) : null}
          </div>
        );
      },
    },
    {
      header: "",
      align: "right",
      cell: (share) =>
        share.status === "pendiente" ? (
          <Button variant="outline" size="sm" onClick={() => onCollect(share)}>
            <HandCoins className="mr-2 h-4 w-4" />
            Cobrar
          </Button>
        ) : null,
    },
  ];

  return (
    <DataTable
      data={shares}
      columns={columns}
      rowKey={(share) => share.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={{
        icon: HandCoins,
        title:
          status === "pendiente"
            ? "No hay repartos pendientes"
            : "No hay cobros registrados",
        description:
          status === "pendiente"
            ? "Los gastos que repartas con este contacto aparecerán aquí."
            : "Cuando cobres un reparto pendiente quedará en este historial.",
      }}
      pagination={pagination}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      ariaLabel="Repartos del contacto"
    />
  );
}
