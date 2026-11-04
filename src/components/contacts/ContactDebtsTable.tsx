import { useState } from "react";
import { HandCoins, Trash2, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ContactDebt } from "@/types/contactDebt";

interface ContactDebtsTableProps {
  debts: ContactDebt[];
  onPay: (debt: ContactDebt) => void;
  onDelete: (debt: ContactDebt) => Promise<void> | void;
}

const directionConfig: Record<
  ContactDebt["direction"],
  { label: string; className: string }
> = {
  por_pagar: {
    label: "Debo",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  },
  por_cobrar: {
    label: "Me debe",
    className:
      "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  },
};

export default function ContactDebtsTable({
  debts,
  onPay,
  onDelete,
}: ContactDebtsTableProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [debtToDelete, setDebtToDelete] = useState<ContactDebt | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!debtToDelete) return;
    setDeleting(true);
    try {
      await onDelete(debtToDelete);
      setDeleteOpen(false);
      setDebtToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  if (debts.length === 0) {
    return (
      <div className="rounded-lg border bg-muted/40 p-6 text-center">
        <Wallet className="mx-auto h-10 w-10 text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">
          No hay deudas registradas con este contacto.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tipo</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {debts.map((debt) => (
              <TableRow key={debt.id}>
                <TableCell>
                  <Badge className={directionConfig[debt.direction].className}>
                    {directionConfig[debt.direction].label}
                  </Badge>
                </TableCell>

                <TableCell className="max-w-56 truncate">
                  {debt.description}
                </TableCell>

                <TableCell className="text-right font-medium whitespace-nowrap">
                  {formatCurrency(debt.amount, debt.currency)}
                </TableCell>

                <TableCell className="whitespace-nowrap">
                  {formatDate(debt.date, "dd/MM/yyyy")}
                </TableCell>

                <TableCell>
                  <Badge
                    variant={debt.status === "pagado" ? "secondary" : "outline"}
                  >
                    {debt.status === "pagado" ? "Pagado" : "Pendiente"}
                  </Badge>
                </TableCell>

                <TableCell>
                  <div className="flex justify-end gap-2">
                    {debt.status === "pendiente" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onPay(debt)}
                      >
                        <HandCoins className="mr-2 h-4 w-4" />
                        Pagar
                      </Button>
                    ) : null}

                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-600"
                      onClick={() => {
                        setDebtToDelete(debt);
                        setDeleteOpen(true);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar deuda?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará el registro de{" "}
              <strong>{debtToDelete?.description}</strong>. Esta acción no
              afecta a las transacciones ya creadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
