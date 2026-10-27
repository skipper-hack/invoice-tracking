import { and, desc, eq, getTableColumns, isNull } from "drizzle-orm";
import { getDb, type Db } from "@/db";
import { invoicePayments, invoices } from "@/db/schema";
import { todayIso } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { PaymentInput } from "@/lib/validation";
import { getInvoice, InvoiceError } from "./invoices";

export type InvoicePayment = typeof invoicePayments.$inferSelect;

export function listPayments(invoiceId: number, db: Db = getDb()): InvoicePayment[] {
  return db.select().from(invoicePayments)
    .where(eq(invoicePayments.invoiceId, invoiceId))
    .orderBy(desc(invoicePayments.receivedOn), desc(invoicePayments.createdAt), desc(invoicePayments.id))
    .all();
}

export function listPaymentActivity(db: Db = getDb()) {
  return db.select({
    ...getTableColumns(invoicePayments),
    invoiceNumber: invoices.number,
    clientName: invoices.clientName,
  }).from(invoicePayments)
    .innerJoin(invoices, eq(invoices.id, invoicePayments.invoiceId))
    .orderBy(desc(invoicePayments.receivedOn), desc(invoicePayments.createdAt), desc(invoicePayments.id))
    .all();
}

export function activePaymentTotal(payments: ReadonlyArray<InvoicePayment>): number {
  return payments.reduce((total, payment) => total + (payment.voidedAt ? 0 : payment.amountCents), 0);
}

export function recordPayment(invoiceId: number, input: PaymentInput, db: Db = getDb()): void {
  db.transaction((tx) => {
    const { id, amount, method, receivedOn, reference } = input;
    const existing = tx.select().from(invoicePayments).where(eq(invoicePayments.id, id)).get();
    if (existing) {
      if (
        existing.invoiceId === invoiceId && existing.amountCents === amount &&
        existing.method === method && existing.receivedOn === receivedOn && existing.reference === reference
      ) return;
      throw new InvoiceError("This payment entry was already submitted with different details. Reload and try again.", "INVALID_PAYMENT");
    }

    const invoice = getInvoice(invoiceId, tx);
    if (!invoice) throw new InvoiceError("Invoice not found", "NOT_FOUND");
    if (invoice.status !== "posted") {
      throw new InvoiceError("Post this invoice before recording a payment.", "NOT_POSTED");
    }
    if (!Number.isSafeInteger(invoice.totalCents)) {
      throw new InvoiceError("This invoice total is too large to track payments accurately.", "INVALID_PAYMENT");
    }
    if (receivedOn > todayIso()) {
      throw new InvoiceError("The payment date cannot be in the future.", "INVALID_PAYMENT");
    }

    const balance = invoice.totalCents - activePaymentTotal(listPayments(invoiceId, tx));
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > balance) {
      throw new InvoiceError(
        `Enter an amount above zero and no more than ${formatMoney(balance, invoice.currency)}.`,
        "INVALID_PAYMENT",
      );
    }

    tx.insert(invoicePayments)
      .values({ id, invoiceId, amountCents: amount, currency: invoice.currency, receivedOn, method, reference })
      .run();
  }, { behavior: "immediate" });
}

export function voidPayment(invoiceId: number, paymentId: string, db: Db = getDb()): void {
  const payment = db.select().from(invoicePayments)
    .where(and(eq(invoicePayments.id, paymentId), eq(invoicePayments.invoiceId, invoiceId)))
    .get();
  if (!payment) throw new InvoiceError("Payment not found", "NOT_FOUND");

  db.update(invoicePayments).set({ voidedAt: new Date() })
    .where(and(
      eq(invoicePayments.id, paymentId),
      eq(invoicePayments.invoiceId, invoiceId),
      isNull(invoicePayments.voidedAt),
    ))
    .run();
}
