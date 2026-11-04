import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import AppLayout from "@/components/layouts/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import RecurringExpensesTable from "@/components/recurring/RecurringExpensesTable";
import RecurringExpenseForm from "@/components/recurring/RecurringExpenseForm";
import { getApiErrorMessage } from "@/lib/utils";
import { recurringExpenseService } from "@/services/recurringExpenseService";
import type { RecurringExpense } from "@/types/recurringExpense";

export default function RecurringExpenses() {
  const [items, setItems] = useState<RecurringExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringExpense | undefined>();

  const fetchItems = async () => {
    setLoading(true);
    try {
      setItems(await recurringExpenseService.getAll());
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Error al cargar los gastos recurrentes"),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchItems();
  }, []);

  const handleNew = () => {
    setEditing(undefined);
    setDialogOpen(true);
  };

  const handleEdit = (item: RecurringExpense) => {
    setEditing(item);
    setDialogOpen(true);
  };

  const handleSuccess = () => {
    setDialogOpen(false);
    setEditing(undefined);
    void fetchItems();
  };

  const handleDelete = async (item: RecurringExpense) => {
    try {
      await recurringExpenseService.delete(item.id);
      toast.success("Recurrente eliminado");
      void fetchItems();
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Error al eliminar el recurrente"),
      );
    }
  };

  return (
    <AppLayout
      title="Gastos recurrentes"
      actions={
        <Button onClick={handleNew}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo recurrente
        </Button>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <RecurringExpensesTable
          recurring={items}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar recurrente" : "Nuevo recurrente"}
            </DialogTitle>
            <DialogDescription>
              Se registrará automáticamente cada mes en la cuenta elegida.
            </DialogDescription>
          </DialogHeader>
          <RecurringExpenseForm
            recurring={editing}
            onSuccess={handleSuccess}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
