import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDatabase } from "@/db";
import { paymentSummary } from "@/lib/payment-status";
import type { PaymentInput } from "@/lib/validation";
import { createInvoice, duplicateInvoice, listInvoices, postInvoice, resetInvoiceToDraft } from "./invoices";
import { activePaymentTotal, listPayments, recordPayment, voidPayment } from "./payments";

let db: ReturnType<typeof createDatabase>;
let invoiceId: number;

beforeEach(() => {
  db = createDatabase(":memory:");
  invoiceId = createInvoice({
    clientName: "Acme Studio",
    clientDetails: "",
    currency: "USD",
    issueDate: "2025-01-01",
    dueDate: "2025-01-15",
    summary: "",
    notes: "",
    items: [{ title: "Design", description: "", workUrl: "", quantity: 1.5, unitPriceCents: 20_000 }],
  }, db);
});

afterEach(() => db.$client.close());

function payment(amount: number): PaymentInput {
  return { id: randomUUID(), amount, receivedOn: "2025-01-10", method: "Bank transfer", reference: "TR-104" };
}

describe("invoice payments", () => {
  it("supports installments and only flags an unpaid balance after the due date", () => {
    postInvoice(invoiceId, db);
    recordPayment(invoiceId, payment(10_000), db);
    const [invoice] = listInvoices({}, db);

    expect(paymentSummary(invoice, invoice.paidCents, "2025-01-15")).toMatchObject({
      status: "partial", balanceCents: 20_000, isOverdue: false,
    });
    expect(paymentSummary(invoice, invoice.paidCents, "2025-01-16").isOverdue).toBe(true);

    recordPayment(invoiceId, payment(20_000), db);
    const [paidInvoice] = listInvoices({}, db);
    expect(paymentSummary(paidInvoice, paidInvoice.paidCents, "2025-01-16")).toMatchObject({
      status: "paid", balanceCents: 0, isOverdue: false,
    });
  });

  it("handles identical retries and rejects conflicting or excessive payments", () => {
    postInvoice(invoiceId, db);
    const first = payment(10_000);
    recordPayment(invoiceId, first, db);
    recordPayment(invoiceId, first, db);

    expect(() => recordPayment(invoiceId, { ...first, amount: 5_000 }, db)).toThrow(/different details/);
    expect(() => recordPayment(invoiceId, payment(20_001), db)).toThrow(/no more than/);
    expect(() => recordPayment(invoiceId, payment(0), db)).toThrow(/above zero/);
    expect(() => recordPayment(invoiceId, { ...payment(1), receivedOn: "2999-01-01" }, db)).toThrow(/future/);
    expect(listPayments(invoiceId, db)).toHaveLength(1);
    expect(activePaymentTotal(listPayments(invoiceId, db))).toBe(10_000);
  });

  it("voids a payment without losing history or affecting a different invoice", () => {
    expect(() => recordPayment(invoiceId, payment(10_000), db)).toThrow(/Post this invoice/);
    postInvoice(invoiceId, db);
    const entry = payment(10_000);
    recordPayment(invoiceId, entry, db);
    const copyId = duplicateInvoice(invoiceId, db);
    expect(listPayments(copyId, db)).toEqual([]);
    expect(() => voidPayment(copyId, entry.id, db)).toThrow(/Payment not found/);
    expect(() => resetInvoiceToDraft(invoiceId, db)).toThrow(/recorded payments/);

    voidPayment(invoiceId, entry.id, db);
    const [voided] = listPayments(invoiceId, db);
    voidPayment(invoiceId, entry.id, db);
    expect(listPayments(invoiceId, db)).toEqual([voided]);
    expect(voided).toMatchObject({ amountCents: 10_000, voidedAt: expect.any(Date) });
    expect(listInvoices({ status: "posted" }, db)[0].paidCents).toBe(0);
    expect(() => resetInvoiceToDraft(invoiceId, db)).not.toThrow();
  });
});
