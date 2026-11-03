import { useState } from "react";
import { MoreHorizontal, Pencil, Repeat, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { formatCurrency, formatDate, getApiErrorMessage } from "@/lib/utils";
import type { Pagination } from "@/types/pagination";
import { type Transfer } from "@/types/transfer";

import DataTable, { type DataTableColumn } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface TransfersTableProps {
  transfers: Transfer[];
  pagination: Pagination;
  loading?: boolean;
  error?: string | null;
  onRetry: () => void;
  onEdit: (transfer: Transfer) => void;
  onDelete: (transfer: Transfer) => Promise<void> | void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export default function TransfersTable({
  transfers,
  pagination,
  loading = false,
  error = null,
  onRetry,
  onEdit,
  onDelete,
  onPageChange,
  onPageSizeChange,
}: TransfersTableProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [transferToDelete, setTransferToDelete] = useState<Transfer | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleRequestDelete = (transfer: Transfer) => {
    setTransferToDelete(transfer);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!transferToDelete) return;

    setDeleteLoading(true);
    try {
      await onDelete(transferToDelete);
      toast.success("Transferencia eliminada exitosamente");
      setDeleteDialogOpen(false);
      setTransferToDelete(null);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Error al eliminar la transferencia"));
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: DataTableColumn<Transfer>[] = [
    {
      header: "Fecha",
      cell: (transfer) => (
        <span className="whitespace-nowrap">
          {formatDate(transfer.date, "dd/MM/yyyy HH:mm")}
        </span>
      ),
    },
    {
      header: "Desde",
      cell: (transfer) =>
        transfer.fromAccount?.name ?? `#${transfer.fromAccountId}`,
    },
    {
      header: "Hacia",
      cell: (transfer) =>
        transfer.toAccount?.name ?? `#${transfer.toAccountId}`,
    },
    {
      header: "Monto origen",
      align: "right",
      cellClassName: "font-medium",
      cell: (transfer) =>
        formatCurrency(transfer.fromAmount, transfer.fromCurrency),
    },
    {
      header: "Monto destino",
      align: "right",
      cellClassName: "font-medium",
      cell: (transfer) =>
        formatCurrency(transfer.toAmount, transfer.toCurrency),
    },
    {
      header: "Descripción",
      cell: (transfer) => (
        <span className="block max-w-48 truncate text-muted-foreground">
          {transfer.description || "—"}
        </span>
      ),
    },
    {
      header: "Acciones",
      align: "right",
      cell: (transfer) => (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
              aria-label={`Acciones para la transferencia ${transfer.id}`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(transfer)}>
                <Pencil className="mr-2 h-4 w-4" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => handleRequestDelete(transfer)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        data={transfers}
        columns={columns}
        rowKey={(transfer) => transfer.id}
        loading={loading}
        error={error}
        onRetry={onRetry}
        empty={{
          icon: Repeat,
          title: "No tienes transferencias registradas",
          description: "Comienza registrando una transferencia entre tus cuentas",
        }}
        pagination={error ? undefined : pagination}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        caption="Lista de transferencias registradas"
        ariaLabel="Listado de transferencias"
        loadingMessage="Cargando transferencias..."
      />

      <AlertDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!deleteLoading) {
            setDeleteDialogOpen(open);

            if (!open) {
              setTransferToDelete(null);
            }
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar transferencia?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminarán también las dos transacciones generadas por esta
              transferencia (eliminación lógica).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteLoading}
            >
              {deleteLoading ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
