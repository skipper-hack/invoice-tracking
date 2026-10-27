import { ArrowDownLeft, ArrowRight, Clock3, Plus, ReceiptText, Wallet } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { ButtonLink, PageHeader, cn } from "@/components/ui";
import { getDb } from "@/db";
import { formatDate, todayIso } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { paymentSummary } from "@/lib/payment-status";
import { routes } from "@/lib/routes";
import { listInvoices } from "@/server/invoices";
import { getSettings } from "@/server/settings";
import { PaymentBadge } from "./_components/payment-badge";
import { SettingsReminder } from "./_components/settings-reminder";

type Props = { searchParams: Promise<{ status?: string | string[] }> };

const filters = [
  { value: "all", label: "All invoices" },
  { value: "outstanding", label: "Outstanding" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "draft", label: "Drafts" },
  { value: "posted", label: "Posted" },
] as const;

const overview = [
  { key: "outstanding", label: "Outstanding", Icon: Wallet },
  { key: "received", label: "Received", Icon: ArrowDownLeft },
  { key: "overdue", label: "Overdue", Icon: Clock3 },
] as const;

const headings = [
  { label: "Client", width: "w-[40%] sm:w-[27%]" },
  { label: "Invoice", width: "hidden w-[19%] lg:table-cell" },
  { label: "Due date", width: "hidden w-[14%] xl:table-cell" },
  { label: "Status", width: "w-[27%] sm:w-[14%]" },
  { label: "Invoice total", width: "hidden w-[13%] text-right sm:table-cell" },
  { label: "Balance", width: "w-[33%] text-right sm:w-[13%]" },
];

export default async function InvoicesPage({ searchParams }: Props) {
  const { status } = await searchParams;
  const filter = filters.find(({ value }) => value === status)?.value ?? "all";
  await connection();
  const today = todayIso();
  const invoices = getDb().transaction((tx) => listInvoices({}, tx)).map((invoice) => ({
    ...invoice,
    payment: paymentSummary(invoice, invoice.paidCents, today),
  }));
  const settings = getSettings();

  const totals = new Map<string, { outstanding: number; received: number; overdue: number }>();
  for (const invoice of invoices) {
    if (invoice.status === "draft") continue;
    const amounts = totals.get(invoice.currency) ?? { outstanding: 0, received: 0, overdue: 0 };
    amounts.outstanding += invoice.payment.balanceCents;
    amounts.received += invoice.payment.paidCents;
    if (invoice.payment.isOverdue) amounts.overdue += invoice.payment.balanceCents;
    totals.set(invoice.currency, amounts);
  }
  if (totals.size === 0) totals.set(settings.currency, { outstanding: 0, received: 0, overdue: 0 });
  const currencies = Array.from(totals.entries()).sort(([left], [right]) => left.localeCompare(right));

  const visibleInvoices = invoices.filter((invoice) => {
    switch (filter) {
      case "draft":
      case "posted":
        return invoice.status === filter;
      case "outstanding":
        return invoice.status === "posted" && invoice.payment.balanceCents > 0;
      case "overdue":
        return invoice.payment.isOverdue;
      case "paid":
        return invoice.payment.status === "paid";
      default:
        return true;
    }
  });

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Manage invoices, record payments and see what’s still due."
        actions={
          <ButtonLink href={routes.newInvoice} variant="primary">
            <Plus size={17} aria-hidden /> New invoice
          </ButtonLink>
        }
      />

      {settings.fullName ? null : <SettingsReminder />}

      <section aria-label="Payment overview" className="mb-7 overflow-hidden rounded-xl border border-zinc-200 bg-white sm:mb-8">
        <h2 className="border-b border-zinc-100 px-4 py-3.5 text-sm font-semibold sm:px-5">Payment overview</h2>
        <dl className="grid gap-px bg-zinc-100 sm:grid-cols-3">
          {overview.map(({ key, label, Icon }) => (
            <div key={key} className="relative min-w-0 bg-white py-3 pr-4 pl-15 sm:py-4 sm:pr-5 sm:pl-17">
              <dt className="text-sm font-medium text-zinc-600">
                <span className={cn(
                  "absolute top-3 left-4 grid size-8 place-items-center rounded-lg sm:top-4 sm:left-5 sm:size-9",
                  key === "overdue" ? "bg-red-50 text-red-800" : "bg-brand-soft text-brand-ink",
                )}>
                  <Icon size={17} strokeWidth={1.8} aria-hidden />
                </span>
                {label}
              </dt>
              {currencies.map(([currency, amounts]) => (
                <dd key={currency} className="text-base font-semibold wrap-anywhere tabular-nums sm:text-lg">
                  {formatMoney(amounts[key], currency)}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Invoice register" className="rounded-xl border border-zinc-200 bg-white">
        <nav aria-label="Filter invoices" className="flex flex-wrap gap-x-5 gap-y-0 border-b border-zinc-200 px-4 sm:px-5">
          {filters.map(({ value, label }) => (
            <Link
              key={value}
              href={value === "all" ? routes.invoices : `${routes.invoices}?status=${value}`}
              aria-current={filter === value ? "page" : undefined}
              className={cn(
                "-mb-px flex min-h-12 items-center border-b-2 px-0.5 text-sm font-medium transition-colors",
                filter === value
                  ? "border-brand text-brand-ink"
                  : "border-transparent text-zinc-600 hover:text-zinc-900",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        {visibleInvoices.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <ReceiptText size={28} strokeWidth={1.5} className="mx-auto mb-3 text-brand" aria-hidden />
            <p className="font-semibold">{invoices.length ? "No invoices match this filter" : "No invoices yet"}</p>
            <p className="mt-1 text-sm text-zinc-600">
              {invoices.length ? "Choose another filter to see more invoices." : "Create a draft to start billing a client."}
            </p>
            <ButtonLink href={invoices.length ? routes.invoices : routes.newInvoice} className="mt-5">
              {invoices.length ? "View all invoices" : "Create an invoice"}
            </ButtonLink>
          </div>
        ) : (
          <table className="w-full table-fixed border-collapse text-sm">
            <thead className="bg-zinc-50 text-left text-xs text-zinc-600">
              <tr>
                {headings.map(({ label, width }) => (
                  <th scope="col" key={label} className={cn("px-2 py-3 font-medium first:pl-4 last:pr-4 sm:px-3 sm:first:pl-5 sm:last:pr-5", width)}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {visibleInvoices.map((invoice) => (
                <tr key={invoice.id} className="transition-colors hover:bg-zinc-50">
                  <td className="px-2 py-3.5 pl-4 sm:px-3 sm:pl-5">
                    <Link href={routes.invoice(invoice.id)} className="block rounded-sm font-semibold wrap-anywhere text-zinc-900 hover:text-brand-ink hover:underline">
                      {invoice.clientName}
                      <span className="sr-only">, {invoice.number ?? "draft invoice"}</span>
                    </Link>
                    <span className="mt-0.5 block text-xs wrap-anywhere text-zinc-600 lg:hidden">
                      {invoice.number ?? "Unnumbered"}
                    </span>
                  </td>
                  <td className="hidden px-3 py-3.5 wrap-anywhere lg:table-cell">
                    <span className="font-medium">{invoice.number ?? "Unnumbered"}</span>
                    <span className="mt-0.5 block text-xs text-zinc-600">{formatDate(invoice.issueDate)}</span>
                  </td>
                  <td className={cn("hidden px-3 py-3.5 xl:table-cell", invoice.payment.isOverdue ? "text-red-800" : "text-zinc-600")}>
                    {invoice.dueDate ? formatDate(invoice.dueDate) : "—"}
                  </td>
                  <td className="px-2 py-3.5 sm:px-3"><PaymentBadge {...invoice.payment} /></td>
                  <td className="hidden px-3 py-3.5 text-right wrap-anywhere text-zinc-600 tabular-nums sm:table-cell">
                    {formatMoney(invoice.totalCents, invoice.currency).replaceAll("\u00a0", " ")}
                  </td>
                  <td className="px-2 py-3.5 pr-4 text-right font-medium wrap-anywhere tabular-nums sm:px-3 sm:pr-5">
                    {invoice.status === "draft" ? "—" : formatMoney(invoice.payment.balanceCents, invoice.currency).replaceAll("\u00a0", " ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-t border-zinc-200 px-4 text-xs text-zinc-600 sm:px-5">
          <span>{visibleInvoices.length} {visibleInvoices.length === 1 ? "invoice" : "invoices"}</span>
          {filter === "all" && visibleInvoices.length > 0 ? (
            <Link href={`${routes.invoices}?status=outstanding`} className="inline-flex items-center gap-1.5 rounded-sm py-2 font-medium text-brand-ink hover:underline">
              View outstanding <ArrowRight size={14} aria-hidden />
            </Link>
          ) : null}
        </div>
      </section>
    </>
  );
}
