import { HandCoins, Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDateOnly } from "@/lib/utils";
import type {
  ContactPlan,
  ContactPlanInstallment,
} from "@/types/installmentPlan";

interface Props {
  plans: ContactPlan[];
  onCollect: (plan: ContactPlan, installment: ContactPlanInstallment) => void;
}

export default function ContactPlansTable({ plans, onCollect }: Props) {
  if (plans.length === 0) {
    return (
      <div className="rounded-lg border bg-muted/40 p-6 text-center">
        <Layers className="mx-auto h-10 w-10 text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">
          No hay planes en cuotas asociados a este contacto.
        </p>
      </div>
    );
  }

  const rows = plans.flatMap((plan) =>
    plan.installments.map((installment) => ({ plan, installment })),
  );

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Plan</TableHead>
            <TableHead>Cuota</TableHead>
            <TableHead>Vence</TableHead>
            <TableHead className="text-right">Importe</TableHead>
            <TableHead className="text-right">Reembolsado</TableHead>
            <TableHead className="text-right">Pendiente</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {rows.map(({ plan, installment }) => (
            <TableRow key={installment.id}>
              <TableCell>
                <div className="font-medium">{plan.description}</div>
                <div className="text-xs text-muted-foreground">
                  {plan.currency}
                </div>
              </TableCell>

              <TableCell className="whitespace-nowrap">
                {installment.number}/{plan.installments.length}
              </TableCell>

              <TableCell className="whitespace-nowrap">
                {formatDateOnly(installment.dueDate)}
              </TableCell>

              <TableCell className="text-right whitespace-nowrap">
                {formatCurrency(installment.amount, plan.currency)}
              </TableCell>

              <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                {formatCurrency(installment.contactPaidAmount, plan.currency)}
              </TableCell>

              <TableCell className="text-right font-medium whitespace-nowrap">
                {formatCurrency(installment.contactPending, plan.currency)}
              </TableCell>

              <TableCell className="text-right">
                {installment.contactPending > 0 ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCollect(plan, installment)}
                  >
                    <HandCoins className="mr-2 h-4 w-4" />
                    Cobrar
                  </Button>
                ) : (
                  <Badge variant="secondary">Cobrada</Badge>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
