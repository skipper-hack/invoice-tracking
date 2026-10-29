import { randomUUID } from "node:crypto";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { InvoicePdfButtons } from "@/components/invoice-pdf-buttons";
import { InvoicePdfPreview } from "@/components/invoice-pdf-preview";
import { ButtonLink, PageHeader } from "@/components/ui";
import { getDb } from "@/db";
import { PAYMENT_METHODS } from "@/db/schema";
import { formatDate, todayIso } from "@/lib/dates";
import { paymentSummary } from "@/lib/payment-status";
import { parseId, routes } from "@/lib/routes";
import { getInvoice } from "@/server/invoices";
import { activePaymentTotal, listPayments } from "@/server/payments";
import { getSettings } from "@/server/settings";
import { InvoiceActions } from "../_components/invoice-actions";
import { PaymentBadge } from "../_components/payment-badge";
import { PaymentPanel } from "../_components/payment-panel";
import { SettingsReminder } from "../_components/settings-reminder";

type Props = { params: Promise<{ id: string }> };

/** Request-scoped, so generateMetadata and the page share a single lookup. */
const loadInvoice = cache(async (id: number) => {
  await connection();
  return getDb().transaction((tx) => {
    const invoice = getInvoice(id, tx);
    return invoice ? { ...invoice, payments: listPayments(id, tx) } : null;
  });
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const invoice = id === null ? null : await loadInvoice(id);
  return { title: invoice ? (invoice.number ?? "Draft invoice") : "Invoice not found" };
}

export default async function InvoicePage({ params }: Props) {
  const id = parseId((await params).id);
  if (id === null) notFound();
  const invoice = await loadInvoice(id);
  if (!invoice) notFound();

  const settings = getSettings();
  const isDraft = invoice.status === "draft";
  const today = todayIso();
  const payment = paymentSummary(invoice, activePaymentTotal(invoice.payments), today);
  // Changes whenever the invoice or the settings change, so the PDF is re-fetched.
  const version = `${invoice.updatedAt.getTime()}-${settings.updatedAt.getTime()}`;

  return (
    <>
      <Link href={routes.invoices} className="mb-4 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-brand-ink hover:underline">
        <ArrowLeft size={16} aria-hidden /> All invoices
      </Link>
      <PageHeader
        title={invoice.number ?? "Draft invoice"}
        description={<span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-medium text-zinc-900">{invoice.clientName}</span>
          <span>Issued {formatDate(invoice.issueDate)}</span>
          {invoice.dueDate ? <span>Due {formatDate(invoice.dueDate)}</span> : null}
          <PaymentBadge {...payment} />
        </span>}
      />

      {settings.fullName ? null : <SettingsReminder />}

      {isDraft && invoice.payments.length === 0 ? null : (
        <PaymentPanel
          invoiceId={invoice.id} currency={invoice.currency} totalCents={invoice.totalCents}
          paidCents={payment.paidCents} balanceCents={payment.balanceCents} payments={invoice.payments}
          methods={PAYMENT_METHODS} today={today} requestId={randomUUID()} isDraft={isDraft}
        />
      )}
      <section aria-labelledby="invoice-document-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="invoice-document-title" className="text-base font-semibold">Invoice document</h2>
          <InvoiceActions invoiceId={invoice.id} status={invoice.status} canReset={payment.paidCents === 0}>
            {isDraft ? <ButtonLink href={routes.editInvoice(invoice.id)}>Edit</ButtonLink> : null}
            <InvoicePdfButtons invoiceId={invoice.id} version={version} />
          </InvoiceActions>
        </div>
        {isDraft ? (
          <p className="mb-3 text-sm text-zinc-600">Post this invoice to assign its number and start recording payments.</p>
        ) : null}
        <InvoicePdfPreview invoiceId={invoice.id} version={version} />
      </section>
    </>
  );
}
