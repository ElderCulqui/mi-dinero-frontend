import { endOfMonth, format, startOfMonth, subDays, subMonths } from "date-fns";

export type DateRangePreset =
  | "last-7"
  | "last-30"
  | "current-month"
  | "previous-month";

export interface DateRangeValue {
  from: string;
  to: string;
}

export const dateRangePresets: Array<{ id: DateRangePreset; label: string }> = [
  { id: "last-7", label: "Últimos 7 días" },
  { id: "last-30", label: "Últimos 30 días" },
  { id: "current-month", label: "Este mes" },
  { id: "previous-month", label: "Mes anterior" },
];

export const toDateInput = (date: Date) => format(date, "yyyy-MM-dd");

export const presetRange = (preset: DateRangePreset): DateRangeValue => {
  const today = new Date();

  if (preset === "last-7") {
    return {
      from: toDateInput(subDays(today, 6)),
      to: toDateInput(today),
    };
  }

  if (preset === "last-30") {
    return {
      from: toDateInput(subDays(today, 29)),
      to: toDateInput(today),
    };
  }

  if (preset === "previous-month") {
    const previousMonth = subMonths(today, 1);

    return {
      from: toDateInput(startOfMonth(previousMonth)),
      to: toDateInput(endOfMonth(previousMonth)),
    };
  }

  return {
    from: toDateInput(startOfMonth(today)),
    to: toDateInput(endOfMonth(today)),
  };
};
