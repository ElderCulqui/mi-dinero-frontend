import { endOfMonth, format, startOfMonth, subDays, subMonths } from "date-fns";

export type DateRangePreset = "current-month" | "previous-month" | "last-30";

export interface DateRangeValue {
  from: string;
  to: string;
}

export const dateRangePresets: Array<{ id: DateRangePreset; label: string }> = [
  { id: "current-month", label: "Este mes" },
  { id: "previous-month", label: "Mes anterior" },
  { id: "last-30", label: "Últimos 30 días" },
];

export const toDateInput = (date: Date) => format(date, "yyyy-MM-dd");

export const presetRange = (preset: DateRangePreset): DateRangeValue => {
  const today = new Date();

  if (preset === "previous-month") {
    const previousMonth = subMonths(today, 1);

    return {
      from: toDateInput(startOfMonth(previousMonth)),
      to: toDateInput(endOfMonth(previousMonth)),
    };
  }

  if (preset === "last-30") {
    return {
      from: toDateInput(subDays(today, 29)),
      to: toDateInput(today),
    };
  }

  return {
    from: toDateInput(startOfMonth(today)),
    to: toDateInput(endOfMonth(today)),
  };
};
