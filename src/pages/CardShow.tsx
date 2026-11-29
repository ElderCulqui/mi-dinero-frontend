import BillingCyclesTable from '@/components/cards/BillingCyclesTable';
import BillingCycleStatementForm from '@/components/cards/BillingCycleStatementForm';
import AppLayout from '@/components/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { billingCycleService } from '@/services/billingCycleService';
import { cardService } from '@/services/cardService';
import { accountService } from '@/services/accountService';
import type { BillingCycle, BillingCycleSummary } from '@/types/billingCycle';
import type { Card as CardData } from '@/types/card';
import type { Account } from '@/types/account';
import { currencyOptions } from '@/types/currency';
import { formatCurrency, formatDateOnly } from '@/lib/utils';
import { ArrowLeft, CreditCard, Loader2, Plus, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import BillingCycleForm from '@/components/cards/BillingCycleForm';
import PayCardDialog from '@/components/cards/PayCardDialog';

export default function CardShow() {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();

    const [card, setCard] = useState<CardData>();
    const [cycles, setCycles] = useState<BillingCycle[]>([]);
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [loading, setLoading] = useState(true);

    const [cycleDialogOpen, setCycleDialogOpen] = useState(false);
    const [editingCycle, setEditingCycle] = useState<BillingCycle | undefined>();
    const [statementDialogOpen, setStatementDialogOpen] = useState(false);
    const [statementCycle, setStatementCycle] = useState<BillingCycle | undefined>();
    const [statementSummary, setStatementSummary] =
        useState<BillingCycleSummary | null>(null);
    const [payDialogOpen, setPayDialogOpen] = useState(false);

    const handlePaymentSuccess = async () => {
        setPayDialogOpen(false);

        if (!id) return;

        try {
            const [cycleData, accountData] = await Promise.all([
                billingCycleService.getByCardId(id),
                accountService.getAll(),
            ]);
            setCycles(cycleData);
            setAccounts(accountData);
        } catch (error) {
            console.error("Reload after card payment error: ", error);
            toast.error(
                "El pago se registró, pero no se pudo recargar el detalle",
            );
        }
    };

    const fetchCycles = async (cardId: string) => {
        const data = await billingCycleService.getByCardId(cardId);
        setCycles(data);
    }

    const handleNewCycle = () => {
        setEditingCycle(undefined);
        setCycleDialogOpen(true);
    }

    const handleEditCyle = (cycle: BillingCycle) => {
        setEditingCycle(cycle);
        setCycleDialogOpen(true);
    }

    const handleCycleSuccess = async () => {
        setCycleDialogOpen(false);
        setEditingCycle(undefined);

        if (id) {
            await fetchCycles(id);
        }
    }

    const handleCycleCancel = () => {
        setCycleDialogOpen(false);
        setEditingCycle(undefined);
    }

    const handleRegisterStatement = (cycle: BillingCycle) => {
        setStatementCycle(cycle);
        setStatementDialogOpen(true);
    };

    const handleStatementSuccess = async () => {
        setStatementDialogOpen(false);
        setStatementCycle(undefined);

        if (id) {
            const [cycleData, accountData] = await Promise.all([
                billingCycleService.getByCardId(id),
                accountService.getAll(),
            ]);
            setCycles(cycleData);
            setAccounts(accountData);
        }
    };

    const handleStatementCancel = () => {
        setStatementDialogOpen(false);
        setStatementCycle(undefined);
    };

    useEffect(() => {
        const cardId = id;

        if (!cardId) {
            setLoading(false);
            return;
        }

        const fetchCardDetail = async () => {
            try {
                setLoading(true);

                const [cardData, cycleData, accountData] = await Promise.all([
                    cardService.getById(id),
                    billingCycleService.getByCardId(id),
                    accountService.getAll(),
                ]);

                setCard(cardData);
                setCycles(cycleData);
                setAccounts(accountData);
            } catch (error) {
                toast.error("Error al cargar el detalle de la tarjeta");
                console.error("Fetch card detail error: ", error);
            } finally {
                setLoading(false);
            }
        };

        fetchCardDetail();
    }, [id]);

    useEffect(() => {
        const latest = [...cycles]
            .filter((cycle) => cycle.statementRegisteredAt)
            .sort(
                (a, b) =>
                    new Date(b.periodEnd).getTime() -
                    new Date(a.periodEnd).getTime(),
            )[0];

        if (!latest) {
            setStatementSummary(null);
            return;
        }

        let cancelled = false;
        billingCycleService
            .getSummary(latest.id)
            .then((summary) => {
                if (!cancelled) setStatementSummary(summary);
            })
            .catch(() => {
                if (!cancelled) setStatementSummary(null);
            });

        return () => {
            cancelled = true;
        };
    }, [cycles]);

    if (loading) {
        return (
        <AppLayout title="Detalle de tarjeta">
            <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        </AppLayout>
        );
    }

    if (!card) {
        return (
        <AppLayout title="Tarjeta no encontrada">
            <Button variant="outline" onClick={() => navigate("/cards")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a tarjetas
            </Button>
        </AppLayout>
        );
    }

    const currency = currencyOptions[card.bankCurrency];
    const money = (value: number | null | undefined) =>
        value === null || value === undefined
            ? "—"
            : formatCurrency(value, card.bankCurrency);

    const penAccount = accounts.find(
        (account) =>
            account.creditCardId === Number(card.id) &&
            account.currency === card.bankCurrency,
    );
    const usdAccount = accounts.find(
        (account) =>
            account.creditCardId === Number(card.id) &&
            account.currency === "USD",
    );
    const hasUsdSide =
        Boolean(usdAccount) ||
        Boolean(
            statementSummary &&
                (statementSummary.computedUsd > 0 ||
                    statementSummary.differenceUsd !== null),
        );
    const usdMoney = (value: number | null | undefined) =>
        value === null || value === undefined
            ? "—"
            : formatCurrency(value, "USD");
    const differenceClass = (value: number | null | undefined) =>
        value !== null && value !== undefined && value !== 0
            ? "font-medium text-destructive"
            : "font-medium";
    const latestStatement = [...cycles]
        .filter((cycle) => cycle.statementRegisteredAt)
        .sort(
            (a, b) =>
                new Date(b.periodEnd).getTime() -
                new Date(a.periodEnd).getTime(),
        )[0];
    const nextCycle = [...cycles]
        .filter((cycle) => cycle.status === "abierto")
        .sort(
            (a, b) =>
                new Date(a.dueDate).getTime() -
                new Date(b.dueDate).getTime(),
        )[0];
    
    return (
        <AppLayout
        title={card.name}
        actions={
            <>
            <Button onClick={() => setPayDialogOpen(true)}>
                <Wallet className="mr-2 h-4 w-4" />
                Pagar tarjeta
            </Button>
            <Button variant="outline" onClick={() => navigate("/cards")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver
            </Button>
            </>
        }
        >
            <Card>
                <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Información de la tarjeta
                </CardTitle>
                </CardHeader>

                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                    <p className="text-sm text-muted-foreground">Nombre</p>
                    <p className="font-medium">{card.name}</p>
                </div>

                <div>
                    <p className="text-sm text-muted-foreground">Marca</p>
                    <p className="font-medium">{card.brand}</p>
                </div>

                <div>
                    <p className="text-sm text-muted-foreground">Moneda</p>
                    <p className="font-medium">
                    {currency.code} ({currency.symbol})
                    </p>
                </div>

                <div>
                    <p className="text-sm text-muted-foreground">Estado</p>
                    <Badge variant={card.isActive ? "default" : "secondary"}>
                    {card.isActive ? "Activa" : "Inactiva"}
                    </Badge>
                </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5" />
                        Resumen de la tarjeta
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                        {latestStatement
                            ? "Según el último estado de cuenta registrado."
                            : "Registra un estado de cuenta para ver la línea utilizada y el crédito disponible del banco."}
                    </p>
                </CardHeader>

                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                        <p className="text-sm text-muted-foreground">
                            Línea de crédito
                        </p>
                        <p className="font-medium">
                            {money(penAccount?.creditLimit)}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Línea utilizada
                        </p>
                        <p className="font-medium">
                            {money(latestStatement?.lineUsed)}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Crédito disponible
                        </p>
                        <p className="font-medium">
                            {money(penAccount?.availableCredit)}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Monto facturado
                        </p>
                        <p className="font-medium">
                            {money(latestStatement?.bankAmount)}
                        </p>
                        {latestStatement?.bankAmountUsd !== null &&
                        latestStatement?.bankAmountUsd !== undefined ? (
                            <p className="text-sm font-medium">
                                {usdMoney(latestStatement.bankAmountUsd)}
                            </p>
                        ) : null}
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Saldo total
                        </p>
                        <p className="font-medium">
                            {money(latestStatement?.totalBalance)}
                        </p>
                        {latestStatement?.totalBalanceUsd !== null &&
                        latestStatement?.totalBalanceUsd !== undefined ? (
                            <p className="text-sm font-medium">
                                {usdMoney(latestStatement.totalBalanceUsd)}
                            </p>
                        ) : null}
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Total calculado por la app
                        </p>
                        <p className="font-medium">
                            {statementSummary
                                ? formatCurrency(
                                      statementSummary.computedPen,
                                      "PEN",
                                  )
                                : "—"}
                        </p>
                        {hasUsdSide ? (
                            <p className="text-sm font-medium">
                                {statementSummary
                                    ? usdMoney(statementSummary.computedUsd)
                                    : "—"}
                            </p>
                        ) : null}
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Diferencia vs estado
                        </p>
                        <p className={differenceClass(statementSummary?.difference)}>
                            {statementSummary
                                ? formatCurrency(
                                      statementSummary.difference ?? 0,
                                      "PEN",
                                  )
                                : "—"}
                        </p>
                        {hasUsdSide ? (
                            <p
                                className={differenceClass(
                                    statementSummary?.differenceUsd,
                                )}
                            >
                                {statementSummary
                                    ? usdMoney(statementSummary.differenceUsd)
                                    : "—"}
                            </p>
                        ) : null}
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Próximo vencimiento
                        </p>
                        <p className="font-medium">
                            {nextCycle
                                ? formatDateOnly(nextCycle.dueDate)
                                : "—"}
                        </p>
                    </div>
                </CardContent>
            </Card>

            <section className="space-y-4">
                <div>
                    <h2 className="text-xl font-semibold">
                        Ciclos de facturación
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Administra los periodos de facturación de tu tarjeta.
                    </p>
                    <Button onClick={handleNewCycle}>
                        <Plus className='mr-2 h-4 w-4' />
                        Nuevo ciclo
                    </Button>
                </div>

                <BillingCyclesTable
                    cycles={cycles}
                    currency={card.bankCurrency}
                    onEdit={handleEditCyle}
                    onRegisterStatement={handleRegisterStatement}
                    onRefresh={() => id && fetchCycles(id)}
                />
            </section>

            <Dialog
                open={cycleDialogOpen}
                onOpenChange={setCycleDialogOpen}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingCycle
                                ? "Editar ciclo de facturación"
                                : "Nuevo ciclo de facturación"}
                        </DialogTitle>
                        <DialogDescription>
                            Define el periodo, vencimiento y monto del ciclo.
                        </DialogDescription>
                    </DialogHeader>

                    <BillingCycleForm 
                        cardId={card.id}
                        cycle={editingCycle}
                        onSuccess={handleCycleSuccess}
                        onCancel={handleCycleCancel}
                    />
                </DialogContent>
            </Dialog>

            <Dialog
                open={statementDialogOpen}
                onOpenChange={setStatementDialogOpen}
            >
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Registrar estado de cuenta</DialogTitle>
                        <DialogDescription>
                            Ingresa los importes del estado del banco para
                            compararlos con lo registrado en la app.
                        </DialogDescription>
                    </DialogHeader>

                    {statementCycle ? (
                        <BillingCycleStatementForm
                            cycle={statementCycle}
                            onSuccess={handleStatementSuccess}
                            onCancel={handleStatementCancel}
                        />
                    ) : null}
                </DialogContent>
            </Dialog>

            <PayCardDialog
                card={card}
                accounts={accounts}
                cycles={cycles}
                open={payDialogOpen}
                onOpenChange={setPayDialogOpen}
                onSuccess={handlePaymentSuccess}
            />

        </AppLayout>
    );
}