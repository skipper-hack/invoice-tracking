import type { InvoiceStatus } from "@/db/schema";

type PaymentStatus = "paid" | "partial" | "unpaid";

export function paymentSummary(
  invoice: { status: InvoiceStatus; dueDate: string | null; totalCents: number },
  paidCents: number,
  today: string,
) {
  const balanceCents = invoice.totalCents - paidCents;
  const status: PaymentStatus | null =
    invoice.status === "draft" ? null : balanceCents === 0 ? "paid" : paidCents > 0 ? "partial" : "unpaid";
  const isOverdue = status !== null && balanceCents > 0 && !!invoice.dueDate && invoice.dueDate < today;
  return { status, paidCents, balanceCents, isOverdue };
}
