const encoder = new TextEncoder();

export type ProductRow = {
  id: string;
  name: string;
  receipt_name: string;
  amount_kopecks: number;
  currency: string;
  entitlement_type: "run_unlock" | "upsell_letter" | "subscription";
  duration_days: number | null;
  active: number;
};

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function kopecksToOutSum(value: number): string {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("INVALID_AMOUNT");
  }
  return (value / 100).toFixed(2);
}

export function normalizeOutSum(value: string): string | null {
  if (!/^\d+(?:\.\d+)?$/.test(value)) return null;
  const [rubles, fraction = ""] = value.split(".");
  const kopecks = fraction.slice(0, 2).padEnd(2, "0");
  if (fraction.slice(2).replace(/0/g, "") !== "") return null;
  return `${rubles}.${kopecks}`;
}

function sortedShpParts(shp: Record<string, string> = {}): string[] {
  return Object.entries(shp)
    .filter(([key, val]) => key.startsWith("Shp_") && val !== "")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`);
}

export async function paymentSignature(
  login: string,
  outSum: string,
  invId: string,
  password1: string,
  encodedReceipt?: string,
  shp: Record<string, string> = {},
): Promise<string> {
  const parts = [login, outSum, invId];
  if (encodedReceipt) parts.push(encodedReceipt);
  parts.push(password1, ...sortedShpParts(shp));
  return await sha256Hex(parts.join(":"));
}

export async function resultSignature(
  outSum: string,
  invId: string,
  password2: string,
  shp: Record<string, string> = {},
): Promise<string> {
  return await sha256Hex([outSum, invId, password2, ...sortedShpParts(shp)].join(":"));
}

export async function successSignature(
  outSum: string,
  invId: string,
  password1: string,
  shp: Record<string, string> = {},
): Promise<string> {
  return await sha256Hex([outSum, invId, password1, ...sortedShpParts(shp)].join(":"));
}

export function collectShp(params: URLSearchParams): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of params.entries()) {
    if (key.startsWith("Shp_")) result[key] = value;
  }
  return result;
}

export function constantTimeEqual(left: string, right: string): boolean {
  const a = encoder.encode(left.toLowerCase());
  const b = encoder.encode(right.toLowerCase());
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/**
 * Формирует JSON-чек для Робокассы (Робочеки СМЗ / 54-ФЗ / НПД).
 * Для НПД: tax="none", payment_object="service", payment_method="full_payment".
 */
export function buildSmzReceipt(receiptName: string, amountKopecks: number): string {
  const cleanName = receiptName.trim().slice(0, 128);
  if (!cleanName) throw new Error("EMPTY_RECEIPT_NAME");
  if (!Number.isInteger(amountKopecks) || amountKopecks <= 0) {
    throw new Error("INVALID_RECEIPT_SUM");
  }
  return JSON.stringify({
    items: [
      {
        name: cleanName,
        quantity: 1,
        sum: amountKopecks / 100,
        payment_method: "full_payment",
        payment_object: "service",
        tax: "none",
      },
    ],
  });
}
