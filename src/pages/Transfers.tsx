import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

import AppLayout from "@/components/layouts/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import TransfersTable from "@/components/transfers/TransfersTable";
import TransferForm from "@/components/transfers/TransferForm";
import { transferService } from "@/services/transferService";
import type { Transfer } from "@/types/transfer";
import { emptyPagination, type Pagination } from "@/types/pagination";
import { getApiErrorMessage } from "@/lib/utils";

export default function Transfers() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTransfer, setEditingTransfer] = useState<Transfer | undefined>();

  useEffect(() => {
    let cancelled = false;

    const fetchTransfers = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await transferService.getAll({ page, pageSize });

        if (cancelled) return;

        setTransfers(response.data);
        setPagination(response.pagination);
      } catch (requestError: unknown) {
        if (cancelled) return;

        setTransfers([]);
        setError(
          getApiErrorMessage(requestError, "Error al cargar las transferencias"),
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchTransfers();

    return () => {
      cancelled = true;
    };
  }, [page, pageSize, reloadKey]);

  const handleNew = () => {
    setEditingTransfer(undefined);
    setDialogOpen(true);
  };

  const handleEdit = (transfer: Transfer) => {
    setEditingTransfer(transfer);
    setDialogOpen(true);
  };

  const handleDelete = async (transfer: Transfer) => {
    await transferService.delete(transfer.id);

    if (transfers.length === 1 && page > 1) {
      setPage((currentPage) => currentPage - 1);
    } else {
      setReloadKey((currentKey) => currentKey + 1);
    }
  };

  const handleSuccess = () => {
    const wasCreating = !editingTransfer;

    setDialogOpen(false);
    setEditingTransfer(undefined);

    if (wasCreating) {
      setPage(1);
    }

    setReloadKey((currentKey) => currentKey + 1);
  };

  const handleCancel = () => {
    setDialogOpen(false);
    setEditingTransfer(undefined);
  };

  const handleDialogChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingTransfer(undefined);
    }
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
  };

  const handlePageSizeChange = (nextPageSize: number) => {
    setPageSize(nextPageSize);
    setPage(1);
  };

  return (
    <AppLayout
      title="Mis transferencias"
      actions={
        <Button onClick={handleNew}>
          <Plus className="mr-2 h-4 w-4" />
          Nueva transferencia
        </Button>
      }
    >
      <TransfersTable
        transfers={transfers}
        pagination={pagination}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((currentKey) => currentKey + 1)}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />

      <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTransfer ? "Editar transferencia" : "Nueva transferencia"}
            </DialogTitle>
            <DialogDescription>
              {editingTransfer
                ? "Modifica los datos de la transferencia"
                : "Registra una transferencia entre tus cuentas"}
            </DialogDescription>
          </DialogHeader>
          <TransferForm
            transfer={editingTransfer}
            onSuccess={handleSuccess}
            onCancel={handleCancel}
          />
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
