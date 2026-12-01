import AppLayout from "@/components/layouts/AppLayout"
import TransactionForm from "@/components/transactions/TransactionForm";
import TransactionFilters from "@/components/transactions/TransactionFilters";
import { emptyTransactionFilters } from "@/lib/transactionFilters";
import TransactionsTable from "@/components/transactions/TransactionsTable";
import SharesDialog from "@/components/transactions/SharesDialog";
import CollectShareDialog from "@/components/transactions/CollectShareDialog";
import type { TransactionShare } from "@/types/transactionShare";
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/utils";
import { accountService } from "@/services/accountService";
import { categoryService } from "@/services/categoryService";
import { transactionService } from "@/services/transactionService";
import type { Account } from "@/types/account";
import type { Category } from "@/types/category";
import type {
  Transaction,
  TransactionFilterValue,
  TransactionPagination,
  TransactionQueryParams,
} from "@/types/transaction";
import { Plus } from "lucide-react"
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const defaultPagination: TransactionPagination = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
}

const hasActiveFilters = (filters: TransactionFilterValue) =>
  filters.accountId !== "all" ||
  filters.categoryId !== "all" ||
  filters.type !== "all" ||
  Boolean(filters.from) ||
  Boolean(filters.to);

export default function Transactions() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [pagination, setPagination] =
      useState<TransactionPagination>(defaultPagination);

    const [splitTxn, setSplitTxn] = useState<Transaction | null>(null);
    const [sharesReloadKey, setSharesReloadKey] = useState(0);
    const [collectTarget, setCollectTarget] = useState<
      { share: TransactionShare; currency: string } | null
    >(null);

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);

    const [accounts, setAccounts] = useState<Account[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [filters, setFilters] = useState<TransactionFilterValue>(
      emptyTransactionFilters,
    );
    const [appliedFilters, setAppliedFilters] = useState<TransactionFilterValue>(
      emptyTransactionFilters,
    );

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingTxn, setEditingTxn] = useState<
      Transaction | undefined
    >();

    useEffect(() => {
      let cancelled = false;

      Promise.all([accountService.getAll(), categoryService.getAll()])
        .then(([accountData, categoryData]) => {
          if (cancelled) return;

          setAccounts(accountData);
          setCategories(categoryData);
        })
        .catch((error: unknown) => {
          if (cancelled) return;

          toast.error(
            getApiErrorMessage(error, "No se pudieron cargar los filtros"),
          );
        });

      return () => {
        cancelled = true;
      };
    }, []);

    useEffect(() => {
      const timer = setTimeout(() => setAppliedFilters(filters), 300);

      return () => clearTimeout(timer);
    }, [filters]);

    const invalidRange = Boolean(
      appliedFilters.from &&
        appliedFilters.to &&
        appliedFilters.from > appliedFilters.to,
    );

    const queryParams = useMemo<TransactionQueryParams>(() => {
      const params: TransactionQueryParams = { page, pageSize };

      if (appliedFilters.accountId !== "all") {
        params.accountId = Number(appliedFilters.accountId);
      }
      if (appliedFilters.categoryId !== "all") {
        params.categoryId = Number(appliedFilters.categoryId);
      }
      if (appliedFilters.type !== "all") {
        params.type = appliedFilters.type;
      }
      if (appliedFilters.from) {
        params.from = new Date(`${appliedFilters.from}T00:00:00`).toISOString();
      }
      if (appliedFilters.to) {
        params.to = new Date(`${appliedFilters.to}T23:59:59.999`).toISOString();
      }

      return params;
    }, [appliedFilters, page, pageSize]);

    useEffect(() => {
      let cancelled = false;
      const fetchTransactions = async () => {
        if (invalidRange) {
          setLoading(false);
          return;
        }

        setLoading(true);

        try {
          const response = await transactionService.getAll(queryParams);

          if (cancelled) return;

          setTransactions(response.data);
          setPagination(response.pagination);
        } catch (error) {
          toast.error(
            getApiErrorMessage(error, "Error al cargar las transacciones"),
          );
        } finally {
          if (!cancelled) {
            setLoading(false)
          }
        }
      };

      void fetchTransactions();

      return () => {
        cancelled = true;
      };  
    }, [queryParams, reloadKey, invalidRange]);

    const handleFiltersChange = (nextFilters: TransactionFilterValue) => {
      setFilters(nextFilters);
      setPage(1);
    };

    const handleNew = () => {
      setEditingTxn(undefined);
      setDialogOpen(true);
    };
  
    const handleEdit = (transaction: Transaction) => {
      setEditingTxn(transaction);
      setDialogOpen(true);
    };

    const handleDelete = async (transaction: Transaction) => {
      await transactionService.delete(transaction.id);

      if (transactions.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        setReloadKey((currentKey) => currentKey + 1);
      }
    };

    const handleSuccess = () => {
      const wasCreating = !editingTxn;

      setDialogOpen(false);
      setEditingTxn(undefined);

      if (wasCreating) {
        setPage(1);
      }

      setReloadKey((currentKey) => currentKey + 1);
    };

    const handleCancel = () => {
      setDialogOpen(false);
      setEditingTxn(undefined);
    };

    const handleDialogChange = (open: boolean) => {
      setDialogOpen(open);
      if (!open) {
        setEditingTxn(undefined);
      }
    };

    const handlePageChange = (nextPage: number) => {
      setPage(nextPage);
    };

    const handlePageSizeChange = (nextPageSize: number) => {
      setPageSize(nextPageSize);
      setPage(1);
    };

    const handleSplit = (transaction: Transaction) => {
      setSplitTxn(transaction);
    };

    const handleCollect = (share: TransactionShare) => {
      if (!splitTxn) return;
      setCollectTarget({ share, currency: splitTxn.account.currency });
    };

    const handleCollectSuccess = () => {
      setCollectTarget(null);
      setSharesReloadKey((key) => key + 1);
      setReloadKey((key) => key + 1);
    };

    return (
      <AppLayout
        title="Mis transaciones"
        actions={
          <Button onClick={handleNew}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva transacción
          </Button>
        }
      >
        <TransactionFilters
          value={filters}
          accounts={accounts}
          categories={categories}
          onChange={handleFiltersChange}
        />

        <TransactionsTable
          transactions={transactions}
          pagination={pagination}
          loading={loading}
          hasFilters={hasActiveFilters(appliedFilters)}
          onEdit={handleEdit}
          onSplit={handleSplit}
          onDelete={handleDelete}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />

        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingTxn ? "Editar transacción" : "Nueva transacción"}
              </DialogTitle>
              <DialogDescription>
                {editingTxn
                  ? "Modifica los detalles de una transacción"
                  : "Completa el formulario para crear una transacción"}
              </DialogDescription>
            </DialogHeader>
            <TransactionForm
              transaction={editingTxn}
              onSuccess={handleSuccess}
              onCancel={handleCancel}
            />
          </DialogContent>
        </Dialog>

        <SharesDialog
          transaction={splitTxn}
          open={!!splitTxn}
          onOpenChange={(open) => {
            if (!open) setSplitTxn(null);
          }}
          onCollect={handleCollect}
          reloadKey={sharesReloadKey}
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
      </AppLayout>
    )
}
