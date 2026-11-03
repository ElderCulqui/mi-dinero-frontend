import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Pagination } from "@/types/pagination";

export type DataTableAlign = "left" | "right" | "center";

export interface DataTableColumn<T> {
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: DataTableAlign;
  headerClassName?: string;
  cellClassName?: string | ((row: T) => string);
}

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  empty?: EmptyStateProps;
  pagination?: Pagination;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  caption?: string;
  ariaLabel?: string;
  loadingMessage?: string;
  className?: string;
}

const alignClass: Record<DataTableAlign, string> = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
};

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50];

function cellClassName<T>(column: DataTableColumn<T>, row: T) {
  const custom =
    typeof column.cellClassName === "function"
      ? column.cellClassName(row)
      : column.cellClassName;

  return cn(alignClass[column.align ?? "left"], custom);
}

export default function DataTable<T>({
  data,
  columns,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  empty,
  pagination,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  caption,
  ariaLabel,
  loadingMessage = "Cargando registros...",
  className,
}: DataTableProps<T>) {
  const EmptyIcon = empty?.icon ?? Inbox;
  const columnCount = columns.length;

  const firstItem = pagination
    ? pagination.total === 0
      ? 0
      : (pagination.page - 1) * pagination.pageSize + 1
    : 0;
  const lastItem = pagination
    ? Math.min(pagination.page * pagination.pageSize, pagination.total)
    : 0;
  const availablePageSizes = pagination
    ? Array.from(new Set([...pageSizeOptions, pagination.pageSize])).sort(
        (a, b) => a - b,
      )
    : pageSizeOptions;

  return (
    <section aria-label={ariaLabel} className={cn("space-y-4", className)}>
      <div className="overflow-hidden rounded-lg border bg-card">
        <Table>
          {caption ? <TableCaption className="sr-only">{caption}</TableCaption> : null}

          <TableHeader>
            <TableRow>
              {columns.map((column, index) => (
                <TableHead
                  key={index}
                  className={cn(alignClass[column.align ?? "left"], column.headerClassName)}
                >
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody>
            {error ? (
              <TableRow>
                <TableCell colSpan={columnCount} className="h-40 text-center">
                  <div
                    role="alert"
                    className="flex flex-col items-center justify-center gap-3 text-muted-foreground"
                  >
                    <AlertTriangle className="h-8 w-8 text-destructive" />
                    <span>{error}</span>
                    {onRetry ? (
                      <Button variant="outline" size="sm" onClick={onRetry}>
                        Reintentar
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ) : loading ? (
              <TableRow>
                <TableCell colSpan={columnCount} className="h-32 text-center">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {loadingMessage}
                  </div>
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnCount} className="h-40 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <EmptyIcon className="h-10 w-10" />
                    <span className="text-base font-medium text-foreground">
                      {empty?.title ?? "No hay registros"}
                    </span>
                    {empty?.description ? (
                      <span className="text-sm">{empty.description}</span>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              data.map((row) => (
                <TableRow key={rowKey(row)}>
                  {columns.map((column, index) => (
                    <TableCell key={index} className={cellClassName(column, row)}>
                      {column.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {pagination.total === 0
              ? "No hay registros"
              : `Mostrando ${firstItem}-${lastItem} de ${pagination.total}`}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Select
              value={String(pagination.pageSize)}
              onValueChange={(value) => onPageSizeChange?.(Number(value))}
            >
              <SelectTrigger
                className="w-[85px]"
                aria-label="Cantidad por página"
              >
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {availablePageSizes.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <span className="text-sm text-muted-foreground">
              Página {pagination.page} de {Math.max(pagination.totalPages, 1)}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPreviousPage || loading}
              onClick={() => onPageChange?.(pagination.page - 1)}
            >
              Anterior
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage || loading}
              onClick={() => onPageChange?.(pagination.page + 1)}
            >
              Siguiente
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
