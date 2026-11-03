export function toMinor(
  value: number | string | null | undefined,
): string | undefined {
  if (value === null || value === undefined || value === "") return undefined;

  const text =
    typeof value === "number"
      ? Number.isFinite(value)
        ? value.toFixed(2)
        : ""
      : value.trim();

  if (!/^-?\d+(\.\d{1,2})?$/.test(text)) {
    throw new Error("Importe inválido");
  }

  const negative = text.startsWith("-");
  const [integerPart, decimalPart = ""] = text.replace("-", "").split(".");
  const digits = `${integerPart}${decimalPart.padEnd(2, "0")}`.replace(
    /^0+(?=\d)/,
    "",
  );

  return `${negative ? "-" : ""}${digits || "0"}`;
}

export function toMinorOrNull(
  value: number | string | null | undefined,
): string | null {
  return toMinor(value) ?? null;
}

export function fromMinor(
  value: number | string | bigint | null | undefined,
): number | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  return Number(BigInt(value)) / 100;
}

export function fromMinorOrNull(
  value: number | string | bigint | null | undefined,
): number | null {
  return fromMinor(value) ?? null;
}

export function formatMinor(
  value: number | string | bigint | null | undefined,
  currency: string,
  symbol: string,
): string {
  const minor = value === null || value === undefined ? 0n : BigInt(value);
  const negative = minor < 0n;
  const absolute = negative ? -minor : minor;
  const major = absolute / 100n;
  const cents = (absolute % 100n).toString().padStart(2, "0");

  return `${negative ? "-" : ""}${symbol} ${major}.${cents} ${currency}`.trim();
}
