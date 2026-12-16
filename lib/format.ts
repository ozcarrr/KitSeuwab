const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function formatPrice(amount: number): string {
  return usd.format(amount);
}

export function formatSticker(n: number): string {
  return `Nº ${String(n).padStart(2, "0")}`;
}
