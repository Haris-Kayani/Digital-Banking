/**
 * Money helpers. All monetary values in the ledger and API are integer paisa (1 PKR = 100 paisa),
 * serialized over JSON as strings (or safe integers) to preserve bigint precision.
 */
export interface FormattedPkrParts {
  sign: "" | "+" | "-";
  currency: "PKR";
  whole: string;
  decimals: string;
}

export function formatPkrParts(
  paisaInput: bigint | number | string,
  options?: { showPlus?: boolean },
): FormattedPkrParts {
  const value = typeof paisaInput === "bigint" ? paisaInput : BigInt(paisaInput);
  const isNegative = value < 0n;
  const abs = isNegative ? -value : value;
  const wholeNum = abs / 100n;
  const decNum = abs % 100n;

  const wholeStr = wholeNum.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const decimalsStr = `.${decNum.toString().padStart(2, "0")}`;

  let sign: "" | "+" | "-" = "";
  if (isNegative) sign = "-";
  else if (options?.showPlus && value > 0n) sign = "+";

  return {
    sign,
    currency: "PKR",
    whole: wholeStr,
    decimals: decimalsStr,
  };
}

export function formatPkr(
  paisaInput: bigint | number | string,
  options?: { showPlus?: boolean },
): string {
  const parts = formatPkrParts(paisaInput, options);
  return `${parts.sign}${parts.currency} ${parts.whole}${parts.decimals}`;
}

export function pkrToPaisa(pkrAmount: number): bigint {
  if (!Number.isFinite(pkrAmount) || pkrAmount < 0) {
    throw new Error("Invalid PKR amount");
  }
  return BigInt(Math.round(pkrAmount * 100));
}
